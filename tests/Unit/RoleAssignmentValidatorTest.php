<?php

namespace Tests\Unit;

use App\Enums\AccessRole;
use App\Enums\UserRole;
use App\Models\User;
use App\Services\RoleAssignmentValidator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class RoleAssignmentValidatorTest extends TestCase
{
    use RefreshDatabase;

    private RoleAssignmentValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();

        $this->validator = new RoleAssignmentValidator;
    }

    public function test_staff_cannot_be_assigned_as_reviewer_in_folder_or_document_access(): void
    {
        $staff = User::factory()->create(['role' => UserRole::Staff]);

        $this->assertFalse($staff->canBeAssignedAs(AccessRole::Reviewer));
        $this->assertTrue($staff->canBeAssignedAs(AccessRole::Contributor));
        $this->assertFalse($this->validator->canAssign($staff, AccessRole::Reviewer));
        $this->assertTrue($this->validator->canAssign($staff, AccessRole::Contributor));

        $this->validator->validateAssignment($staff, AccessRole::Contributor);

        $this->expectException(ValidationException::class);
        $this->validator->validateAssignment($staff, AccessRole::Reviewer);
    }

    public function test_manajer_can_be_assigned_as_reviewer_or_contributor(): void
    {
        $manajer = User::factory()->create(['role' => UserRole::Manajer]);

        $this->assertTrue($manajer->canBeAssignedAs(AccessRole::Reviewer));
        $this->assertTrue($manajer->canBeAssignedAs(AccessRole::Contributor));

        $this->validator->validateAssignment($manajer, AccessRole::Reviewer);
        $this->validator->validateAssignment($manajer, AccessRole::Contributor);
        $this->addToAssertionCount(1);
    }

    public function test_demoting_manajer_to_staff_is_rejected_when_holding_folder_manajer_access(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $manajer = User::factory()->create(['role' => UserRole::Manajer]);

        $folderId = DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => 'Folder Keuangan',
            'created_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('folder_access')->insert([
            'folder_id' => $folderId,
            'user_id' => $manajer->id,
            'role' => AccessRole::Reviewer->value,
            'assigned_by' => $admin->id,
            'created_at' => now(),
        ]);

        $this->assertFalse($this->validator->canChangeRole($manajer, UserRole::Staff));

        try {
            $this->validator->validateRoleChange($manajer, UserRole::Staff);
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                ['Cabut akses reviewer-nya terlebih dahulu.'],
                $exception->errors()['role'],
            );
        }
    }

    public function test_demoting_manajer_to_staff_is_rejected_when_holding_document_manajer_access(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $manajer = User::factory()->create(['role' => UserRole::Manajer]);

        $folderId = DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => 'Folder Legal',
            'created_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $documentId = DB::table('documents')->insertGetId([
            'folder_id' => $folderId,
            'document_number' => 'DOC-001',
            'title' => 'SOP Keamanan',
            'status' => 'draft',
            'inherit_permissions' => false,
            'created_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('document_access')->insert([
            'document_id' => $documentId,
            'user_id' => $manajer->id,
            'role' => AccessRole::Reviewer->value,
            'assigned_by' => $admin->id,
            'created_at' => now(),
        ]);

        $this->assertFalse($this->validator->canChangeRole($manajer, UserRole::Staff));

        try {
            $this->validator->validateRoleChange($manajer, UserRole::Staff);
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                ['Cabut akses reviewer-nya terlebih dahulu.'],
                $exception->errors()['role'],
            );
        }
    }

    public function test_demoting_manajer_to_staff_is_allowed_when_no_manajer_access_remains(): void
    {
        $admin = User::factory()->create(['is_system_admin' => true]);
        $manajer = User::factory()->create(['role' => UserRole::Manajer]);

        $folderId = DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => 'Folder Umum',
            'created_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('folder_access')->insert([
            'folder_id' => $folderId,
            'user_id' => $manajer->id,
            'role' => AccessRole::Contributor->value,
            'assigned_by' => $admin->id,
            'created_at' => now(),
        ]);

        $this->assertTrue($this->validator->canChangeRole($manajer, UserRole::Staff));
        $this->validator->validateRoleChange($manajer, UserRole::Staff);
        $this->addToAssertionCount(1);
    }
}
