<?php

namespace App\Services;

use App\Enums\AccessRole;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoleAssignmentValidator
{
    public function canAssign(User $user, AccessRole $accessRole): bool
    {
        return $user->canBeAssignedAs($accessRole);
    }

    /**
     * Enforce rule (b): only users with users.role = 'manajer' may be assigned as 'reviewer'.
     *
     * @throws ValidationException
     */
    public function validateAssignment(User $user, AccessRole $accessRole): void
    {
        if (! $this->canAssign($user, $accessRole)) {
            throw ValidationException::withMessages([
                'role' => ['Hanya pengguna dengan jabatan Manajer yang boleh ditugaskan sebagai Reviewer.'],
            ]);
        }
    }

    public function hasActiveManagerAccess(User $user): bool
    {
        $hasFolderReviewerAccess = DB::table('folder_access')
            ->where('user_id', $user->id)
            ->where('role', AccessRole::Reviewer->value)
            ->exists();

        if ($hasFolderReviewerAccess) {
            return true;
        }

        return DB::table('document_access')
            ->where('user_id', $user->id)
            ->where('role', AccessRole::Reviewer->value)
            ->exists();
    }

    public function canChangeRole(User $user, UserRole $newRole): bool
    {
        if ($user->isManajer() && $newRole === UserRole::Staff) {
            return ! $this->hasActiveManagerAccess($user);
        }

        return true;
    }

    /**
     * Enforce rule (f): reject demoting Manajer to Staff while holding any 'reviewer' access.
     *
     * @throws ValidationException
     */
    public function validateRoleChange(User $user, UserRole $newRole): void
    {
        if (! $this->canChangeRole($user, $newRole)) {
            throw ValidationException::withMessages([
                'role' => ['Cabut akses reviewer-nya terlebih dahulu.'],
            ]);
        }
    }
}
