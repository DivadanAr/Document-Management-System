<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class NavigationAccessTest extends TestCase
{
    use RefreshDatabase;

    private function createFolderForUser(User $creator): int
    {
        return DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => 'Folder Demo',
            'created_by' => $creator->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_admin_sees_staff_and_admin_menu_items(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('auth.roleLabel', 'Admin')
                ->where('navigation', fn ($items) => collect($items)->pluck('key')->all() === [
                    'dashboard',
                    'documents',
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
        $admin = User::factory()->create(['is_system_admin' => true]);
        $manajer = User::factory()->create();
        $folderId = $this->createFolderForUser($admin);

        DB::table('folder_access')->insert([
            'folder_id' => $folderId,
            'user_id' => $manajer->id,
            'role' => 'manajer',
            'assigned_by' => $admin->id,
            'created_at' => now(),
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
                    'review-queue',
                    'notifications',
                ])
            );
    }

    public function test_staff_sees_only_staff_menu_items(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $staff = User::factory()->create();
        $folderId = $this->createFolderForUser($admin);

        DB::table('folder_access')->insert([
            'folder_id' => $folderId,
            'user_id' => $staff->id,
            'role' => 'staff',
            'assigned_by' => $admin->id,
            'created_at' => now(),
        ]);

        $this->actingAs($staff)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('auth.roleLabel', 'Staff')
                ->where('navigation', fn ($items) => collect($items)->pluck('key')->all() === [
                    'dashboard',
                    'documents',
                    'notifications',
                ])
            );
    }

    public function test_staff_gets_403_on_admin_and_review_routes(): void
    {
        $staff = User::factory()->create();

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

    public function test_manajer_can_access_review_queue_but_gets_403_on_admin_routes(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $manajer = User::factory()->create();
        $folderId = $this->createFolderForUser($admin);

        DB::table('folder_access')->insert([
            'folder_id' => $folderId,
            'user_id' => $manajer->id,
            'role' => 'manajer',
            'assigned_by' => $admin->id,
            'created_at' => now(),
        ]);

        $this->actingAs($manajer)
            ->get(route('reviews.index'))
            ->assertOk();

        $this->actingAs($manajer)
            ->get(route('admin.users.index'))
            ->assertForbidden();
    }

    public function test_admin_can_access_admin_and_review_routes(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);

        foreach ([
            route('reviews.index'),
            route('admin.users.index'),
            route('admin.tags.index'),
            route('admin.folder-access.index'),
            route('admin.folders.index'),
            route('admin.access.index'),
            route('admin.trash.index'),
            route('admin.audit-logs.index'),
        ] as $url) {
            $this->actingAs($admin)->get($url)->assertOk();
        }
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
        $this->actingAs($activeUser)->get(route('dashboard'))->assertOk();

        $activeUser->forceFill(['is_active' => false])->save();

        $this->actingAs($activeUser)
            ->get(route('dashboard'))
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
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('unreadNotificationsCount', 1)
            );
    }
}
