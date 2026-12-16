<?php

namespace App\Models;

use App\Enums\AccessRole;
use App\Enums\UserRole;
use App\Support\AccessControl;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property UserRole $role
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property bool $is_system_admin
 * @property bool $is_active
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_system_admin' => 'boolean',
            'is_active' => 'boolean',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
        ];
    }

    public function isAdmin(): bool
    {
        return (bool) $this->is_system_admin;
    }

    public function isManajer(): bool
    {
        return $this->role === UserRole::Manajer;
    }

    public function isStaff(): bool
    {
        return true;
    }

    public function canBeAssignedAs(AccessRole $role): bool
    {
        if ($role === AccessRole::Reviewer) {
            return $this->isManajer();
        }

        return true;
    }

    public function folderAccessRole(int $folderId): ?AccessRole
    {
        $role = DB::table('folder_access')
            ->where('folder_id', $folderId)
            ->where('user_id', $this->id)
            ->value('role');

        return is_string($role) ? AccessRole::tryFrom($role) : null;
    }

    public function documentAccessRole(int $documentId): ?AccessRole
    {
        $role = DB::table('document_access')
            ->where('document_id', $documentId)
            ->where('user_id', $this->id)
            ->value('role');

        return is_string($role) ? AccessRole::tryFrom($role) : null;
    }

    public function hasRole(string $role): bool
    {
        return match (strtolower($role)) {
            'admin' => $this->isAdmin(),
            'manajer' => $this->isManajer(),
            'staff' => $this->isStaff(),
            default => false,
        };
    }

    /**
     * @param  array<int, string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<int, string>
     */
    public function roles(): array
    {
        $roles = [];

        if ($this->isAdmin()) {
            $roles[] = 'Admin';
        }

        if ($this->isManajer()) {
            $roles[] = 'Manajer';
        }

        if ($roles === []) {
            $roles[] = 'Staff';
        }

        return $roles;
    }

    public function roleLabel(): string
    {
        return implode(' • ', $this->roles());
    }

    public function unreadNotificationsCount(): int
    {
        return DB::table('notifications')
            ->where('user_id', $this->id)
            ->where('is_read', false)
            ->count();
    }

    public function pendingReviewCount(): int
    {
        $allFolders = Folder::query()->get(['id', 'parent_id'])->keyBy('id');
        $reviewerFolderIds = AccessControl::reviewerFolderIds($this, $allFolders);

        $query = DB::table('documents')
            ->whereNull('deleted_at')
            ->where('status', 'pending_review');

        AccessControl::applyReviewerDocumentFilter($query, $this, $reviewerFolderIds, 'documents');

        return $query->count();
    }
}
