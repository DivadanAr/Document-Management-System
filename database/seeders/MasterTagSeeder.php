<?php

namespace Database\Seeders;

use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;

class MasterTagSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $creatorId = User::query()->where('is_system_admin', true)->value('id')
            ?? User::query()->value('id');

        if (! $creatorId) {
            return;
        }

        $tags = [
            ['name' => 'Wajib', 'color_hex' => '#EF6461', 'is_active' => true],
            ['name' => 'HR', 'color_hex' => '#247158', 'is_active' => true],
            ['name' => 'IT', 'color_hex' => '#00A6FB', 'is_active' => true],
            ['name' => 'Formulir', 'color_hex' => '#A8650A', 'is_active' => true],
            ['name' => 'Kebijakan', 'color_hex' => '#7C5CD6', 'is_active' => true],
            ['name' => 'Template', 'color_hex' => '#0C8861', 'is_active' => true],
            ['name' => 'Jadwal', 'color_hex' => '#E8A33D', 'is_active' => false],
        ];

        foreach ($tags as $tag) {
            Tag::query()->updateOrCreate(
                ['name' => $tag['name']],
                [
                    'color_hex' => $tag['color_hex'],
                    'is_active' => $tag['is_active'],
                    'created_by' => $creatorId,
                ],
            );
        }
    }
}
