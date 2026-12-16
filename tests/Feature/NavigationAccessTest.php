<?php

namespace Tests\Feature;

use App\Enums\AccessRole;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class NavigationAccessTest extends TestCase
{
    use RefreshDatabase;

    private function createFolderForUser(User $creator, string $name = 'Folder Demo'): int
    {
        return DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => $name,
            'created_by' => $creator->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_admin_sees_staff_and_admin_menu_items_without_review_queue(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => true,
        ]);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('auth.roleLabel', 'Admin')
                ->where('navigation', fn ($items) => collect($items)->pluck('key')->all() === [
                    'dashboard',
                    'documents',
                    'folders',
                    'users',
                    'tags',
                    'folder-access',
                    'trash',
                    'audit-logs',
                    'notifications',
                ])
            );
    }

    public function test_manajer_sees_staff_and_review_queue_menu_items(): void
    {
        $manajer = User::factory()->create([
            'role' => UserRole::Manajer,
            'is_system_admin' => false,
        ]);

        $this->actingAs($manajer)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('auth.roleLabel', 'Manajer')
                ->where('navigation', fn ($items) => collect($items)->pluck('key')->all() === [
                    'dashboard',
                    'documents',
                    'folders',
                    'review-queue',
                    'notifications',
                ])
            );
    }

    public function test_staff_sees_only_staff_menu_items(): void
    {
        $staff = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => false,
        ]);

        $this->actingAs($staff)
            ->get(route('dashboard'))
            ->assertRedirect(route('documents.index'));

        $this->actingAs($staff)
            ->get(route('documents.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('documents/index')
                ->where('auth.roleLabel', 'Staff')
                ->where('navigation', fn ($items) => collect($items)->pluck('key')->all() === [
                    'documents',
                    'folders',
                    'notifications',
                ])
            );
    }

    public function test_staff_gets_403_on_admin_and_review_routes(): void
    {
        $staff = User::factory()->create(['role' => UserRole::Staff]);

        $this->actingAs($staff)
            ->get(route('folders.index'))
            ->assertOk();

        $forbiddenRoutes = [
            route('reviews.index'),
            route('admin.users.index'),
            route('admin.tags.index'),
            route('admin.folder-access.index'),
            route('admin.folders.index'),
            route('admin.access.index'),
            route('admin.trash.index'),
            route('admin.audit-logs.index'),
        ];

        foreach ($forbiddenRoutes as $url) {
            $this->actingAs($staff)
                ->get($url)
                ->assertForbidden()
                ->assertInertia(fn (Assert $page) => $page->component('errors/forbidden'));
        }
    }

    public function test_admin_with_staff_role_gets_403_on_review_queue_route(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => true,
        ]);

        $this->actingAs($admin)
            ->get(route('reviews.index'))
            ->assertForbidden()
            ->assertInertia(fn (Assert $page) => $page->component('errors/forbidden'));
    }

    public function test_manajer_can_access_review_queue_but_gets_403_on_admin_routes(): void
    {
        $manajer = User::factory()->create(['role' => UserRole::Manajer]);

        $this->actingAs($manajer)
            ->get(route('folders.index'))
            ->assertOk();

        $this->actingAs($manajer)
            ->get(route('reviews.index'))
            ->assertOk();

        $this->actingAs($manajer)
            ->get(route('admin.users.index'))
            ->assertForbidden();
    }

    public function test_admin_can_access_admin_routes_and_dual_role_admin_manajer_can_access_both(): void
    {
        $adminOnly = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => true,
        ]);

        foreach ([
            route('admin.users.index'),
            route('admin.tags.index'),
            route('admin.folder-access.index'),
            route('admin.folders.index'),
            route('admin.access.index'),
            route('admin.trash.index'),
            route('admin.audit-logs.index'),
        ] as $url) {
            $this->actingAs($adminOnly)->get($url)->assertOk();
        }

        $adminManajer = User::factory()->create([
            'role' => UserRole::Manajer,
            'is_system_admin' => true,
        ]);

        $this->actingAs($adminManajer)->get(route('reviews.index'))->assertOk();
        $this->actingAs($adminManajer)->get(route('admin.users.index'))->assertOk();
    }

    public function test_mixed_user_can_be_manajer_in_folder_a_and_staff_in_folder_b(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $campuran = User::factory()->create(['role' => UserRole::Manajer]);

        $folderA = $this->createFolderForUser($admin, 'Folder A');
        $folderB = $this->createFolderForUser($admin, 'Folder B');

        DB::table('folder_access')->insert([
            [
                'folder_id' => $folderA,
                'user_id' => $campuran->id,
                'role' => AccessRole::Reviewer->value,
                'assigned_by' => $admin->id,
                'created_at' => now(),
            ],
            [
                'folder_id' => $folderB,
                'user_id' => $campuran->id,
                'role' => AccessRole::Contributor->value,
                'assigned_by' => $admin->id,
                'created_at' => now(),
            ],
        ]);

        $this->assertTrue($campuran->isManajer());
        $this->assertSame(AccessRole::Reviewer, $campuran->folderAccessRole($folderA));
        $this->assertSame(AccessRole::Contributor, $campuran->folderAccessRole($folderB));
    }

    public function test_inactive_user_cannot_login_and_deactivated_session_is_logged_out(): void
    {
        $inactive = User::factory()->create(['is_active' => false]);

        $this->post(route('login.store'), [
            'email' => $inactive->email,
            'password' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();

        $activeUser = User::factory()->create(['is_active' => true]);
        $this->actingAs($activeUser)->get(route('documents.index'))->assertOk();

        $activeUser->forceFill(['is_active' => false])->save();

        $this->actingAs($activeUser)
            ->get(route('documents.index'))
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_unread_notifications_count_is_shared_accurately(): void
    {
        $user = User::factory()->create();

        DB::table('notifications')->insert([
            [
                'user_id' => $user->id,
                'type' => 'info',
                'title' => 'Unread 1',
                'message' => 'Message 1',
                'is_read' => false,
                'created_at' => now(),
            ],
            [
                'user_id' => $user->id,
                'type' => 'info',
                'title' => 'Read 1',
                'message' => 'Message 2',
                'is_read' => true,
                'created_at' => now(),
            ],
        ]);

        $this->actingAs($user)
            ->get(route('documents.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('unreadNotificationsCount', 1)
            );
    }
}
