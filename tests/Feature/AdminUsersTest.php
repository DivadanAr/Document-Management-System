<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminUsersTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_users_page(): void
    {
        $admin = User::factory()->create([
            'name' => 'Rina Hartono',
            'role' => UserRole::Staff,
            'is_system_admin' => true,
            'is_active' => true,
        ]);

        User::factory()->create([
            'name' => 'Amelia Putri',
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->get(route('admin.users.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users/index')
                ->where('totalUsersCount', 2)
                ->has('users', 2)
            );
    }

    public function test_admin_can_create_and_update_user(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::Staff,
            'is_system_admin' => true,
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->post(route('admin.users.store'), [
                'name' => 'Dewi Lestari',
                'email' => 'dewi.lestari@filenta.test',
                'password' => 'password123',
                'role' => 'staff',
                'is_active' => true,
                'is_system_admin' => false,
            ])
            ->assertRedirect();

        $created = User::query()->where('email', 'dewi.lestari@filenta.test')->firstOrFail();

        $this->actingAs($admin)
            ->patch(route('admin.users.update', $created), [
                'name' => 'Dewi Lestari',
                'email' => 'dewi.lestari@filenta.test',
                'role' => 'manajer',
                'is_active' => false,
                'is_system_admin' => false,
            ])
            ->assertRedirect();

        $created->refresh();
        $this->assertSame(UserRole::Manajer, $created->role);
        $this->assertFalse($created->is_active);
    }
}
