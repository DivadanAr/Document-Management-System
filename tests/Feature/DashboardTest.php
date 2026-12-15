<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_non_admin_user_does_not_receive_admin_dashboard_data()
    {
        $staff = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => false,
        ]);

        $this->actingAs($staff)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('adminDashboard', null)
            );
    }

    public function test_admin_user_receives_admin_dashboard_metrics_and_recent_activities()
    {
        $admin = User::factory()->create([
            'name' => 'Rina Hartono',
            'role' => UserRole::Staff,
            'is_system_admin' => true,
            'is_active' => true,
        ]);

        User::factory()->create(['is_active' => true]);
        User::factory()->create(['is_active' => false]);

        $folderId = DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => 'Keuangan',
            'created_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('documents')->insert([
            [
                'folder_id' => $folderId,
                'document_number' => 'DOC-001',
                'title' => 'Laporan Keuangan',
                'status' => 'pending_review',
                'created_by' => $admin->id,
                'created_at' => now()->subDays(5),
                'updated_at' => now()->subDays(4),
                'deleted_at' => null,
            ],
            [
                'folder_id' => $folderId,
                'document_number' => 'DOC-002',
                'title' => 'Arsip Lama',
                'status' => 'draft',
                'created_by' => $admin->id,
                'created_at' => now()->subDays(2),
                'updated_at' => now()->subDays(2),
                'deleted_at' => now(),
            ],
        ]);

        DB::table('audit_logs')->insert([
            'user_id' => $admin->id,
            'action' => 'login',
            'ip_address' => '10.2.4.5',
            'details' => json_encode([]),
            'created_at' => now(),
        ]);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('adminDashboard.stats.activeUsersCount', 2)
                ->where('adminDashboard.stats.inactiveUsersCount', 1)
                ->where('adminDashboard.stats.pendingReviewCount', 1)
                ->where('adminDashboard.stats.trashCount', 1)
                ->where('adminDashboard.attention.stalePendingReviewCount', 1)
                ->where('adminDashboard.attention.neverLoggedInUsersCount', 1)
                ->where('adminDashboard.attention.trashCount', 1)
                ->has('adminDashboard.recentActivities', 1)
                ->where('adminDashboard.recentActivities.0.ipAddress', '10.2.4.5')
            );
    }
}
