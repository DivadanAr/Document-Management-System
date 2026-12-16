<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\RoleAssignmentValidator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString() ?: 'all';
        $adminFilter = $request->string('admin')->toString() ?: 'all';

        $totalUsersCount = User::query()->count();

        $query = User::query()->orderBy('name');

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        if ($adminFilter === 'admin') {
            $query->where('is_system_admin', true);
        } elseif ($adminFilter === 'non_admin') {
            $query->where('is_system_admin', false);
        }

        $users = $query->get();

        $userIds = $users->pluck('id')->all();

        $lastLogins = $userIds === []
            ? collect()
            : DB::table('audit_logs')
                ->select('user_id', DB::raw('MAX(created_at) as last_login_at'))
                ->whereIn('user_id', $userIds)
                ->whereIn('action', ['login', 'user.login', 'auth.login'])
                ->groupBy('user_id')
                ->pluck('last_login_at', 'user_id');

        $folderMap = DB::table('folders')
            ->whereNull('deleted_at')
            ->select('id', 'parent_id', 'name')
            ->get()
            ->keyBy('id');

        $folderAccessRows = $userIds === []
            ? collect()
            : DB::table('folder_access')
                ->whereIn('user_id', $userIds)
                ->whereIn('folder_id', $folderMap->keys()->all())
                ->select('user_id', 'folder_id', 'role')
                ->get()
                ->groupBy('user_id');

        $mappedUsers = $users->map(function (User $user) use ($lastLogins, $folderMap, $folderAccessRows): array {
            $accesses = ($folderAccessRows->get($user->id) ?? collect())
                ->map(function (object $access) use ($folderMap): array {
                    return [
                        'folderId' => (int) $access->folder_id,
                        'path' => $this->resolveFolderPath((int) $access->folder_id, $folderMap),
                        'role' => $access->role === 'reviewer' ? 'Reviewer' : 'Contributor',
                    ];
                })
                ->sortBy('path')
                ->values()
                ->all();

            $lastLoginRaw = $lastLogins->get($user->id);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'isSystemAdmin' => (bool) $user->is_system_admin,
                'isActive' => (bool) $user->is_active,
                'lastLoginAt' => $lastLoginRaw
                    ? Carbon::parse((string) $lastLoginRaw)->locale('id')->translatedFormat('j M, H:i')
                    : null,
                'folderCount' => count($accesses),
                'folderAccesses' => $accesses,
            ];
        })->values()->all();

        return Inertia::render('admin/users/index', [
            'users' => $mappedUsers,
            'totalUsersCount' => $totalUsersCount,
            'filters' => [
                'status' => in_array($status, ['all', 'active', 'inactive'], true) ? $status : 'all',
                'admin' => in_array($adminFilter, ['all', 'admin', 'non_admin'], true) ? $adminFilter : 'all',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(['staff', 'manajer'])],
            'is_active' => ['required', 'boolean'],
            'is_system_admin' => ['required', 'boolean'],
        ]);

        $user = new User([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        $user->forceFill([
            'role' => UserRole::from($validated['role']),
            'is_active' => (bool) $validated['is_active'],
            'is_system_admin' => (bool) $validated['is_system_admin'],
            'email_verified_at' => now(),
        ])->save();

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()?->id,
            'action' => 'user.create',
            'entity_type' => 'user',
            'entity_id' => $user->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'target_name' => $user->name,
                'description' => "{$request->user()?->name} menambahkan pengguna {$user->name}",
            ]),
            'created_at' => now(),
        ]);

        return back();
    }

    public function update(Request $request, User $user, RoleAssignmentValidator $validator): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(['staff', 'manajer'])],
            'is_active' => ['required', 'boolean'],
            'is_system_admin' => ['required', 'boolean'],
        ]);

        if ($request->user()?->id === $user->id) {
            if (! $validated['is_active']) {
                throw ValidationException::withMessages([
                    'is_active' => ['Anda tidak dapat menonaktifkan akun Anda sendiri.'],
                ]);
            }

            if (! $validated['is_system_admin']) {
                throw ValidationException::withMessages([
                    'is_system_admin' => ['Anda tidak dapat mencabut hak admin sistem Anda sendiri.'],
                ]);
            }
        }

        $newRole = UserRole::from($validated['role']);
        $validator->validateRoleChange($user, $newRole);

        $wasActive = (bool) $user->is_active;

        $user->fill([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        $user->forceFill([
            'role' => $newRole,
            'is_active' => (bool) $validated['is_active'],
            'is_system_admin' => (bool) $validated['is_system_admin'],
        ])->save();

        $action = 'user.update';
        $description = "{$request->user()?->name} memperbarui data pengguna {$user->name}";

        if ($wasActive && ! $user->is_active) {
            $action = 'user.deactivate';
            $description = "{$request->user()?->name} menonaktifkan akun {$user->name}";
        } elseif (! $wasActive && $user->is_active) {
            $action = 'user.activate';
            $description = "{$request->user()?->name} mengaktifkan akun {$user->name}";
        }

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()?->id,
            'action' => $action,
            'entity_type' => 'user',
            'entity_id' => $user->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'target_name' => $user->name,
                'description' => $description,
            ]),
            'created_at' => now(),
        ]);

        return back();
    }

    public function sendPasswordReset(Request $request, User $user): RedirectResponse
    {
        Password::broker()->sendResetLink(['email' => $user->email]);

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()?->id,
            'action' => 'user.password_reset_sent',
            'entity_type' => 'user',
            'entity_id' => $user->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'target_name' => $user->name,
                'description' => "{$request->user()?->name} mengirim tautan reset password ke {$user->name}",
            ]),
            'created_at' => now(),
        ]);

        return back();
    }

    /**
     * @param  \Illuminate\Support\Collection<int|string, object>  $folderMap
     */
    private function resolveFolderPath(int $folderId, mixed $folderMap): string
    {
        $segments = [];
        $currentId = $folderId;
        $guard = 0;

        while ($currentId !== null && $guard < 20) {
            $folder = $folderMap->get($currentId);
            if (! $folder) {
                break;
            }

            array_unshift($segments, (string) $folder->name);
            $currentId = $folder->parent_id !== null ? (int) $folder->parent_id : null;
            $guard++;
        }

        return implode(' / ', $segments);
    }
}
