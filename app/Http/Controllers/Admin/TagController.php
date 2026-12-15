<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TagController extends Controller
{
    public function index(): Response
    {
        $documentCounts = DB::table('document_tags')
            ->select('tag_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('tag_id')
            ->pluck('aggregate', 'tag_id');

        $tags = Tag::query()
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(fn (Tag $tag): array => [
                'id' => $tag->id,
                'name' => $tag->name,
                'colorHex' => strtoupper($tag->color_hex),
                'isActive' => (bool) $tag->is_active,
                'documentCount' => (int) ($documentCounts->get($tag->id) ?? 0),
            ])
            ->values()
            ->all();

        return Inertia::render('admin/tags/index', [
            'tags' => $tags,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('tags', 'name')],
            'color_hex' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ], [
            'name.required' => 'Nama tag wajib diisi.',
            'name.max' => 'Nama tag maksimal 100 karakter.',
            'name.unique' => 'Nama tag sudah digunakan.',
            'color_hex.required' => 'Warna tag wajib dipilih.',
            'color_hex.regex' => 'Format warna harus berupa kode hex yang valid.',
        ]);

        Tag::query()->create([
            'name' => trim($validated['name']),
            'color_hex' => strtoupper($validated['color_hex']),
            'is_active' => true,
            'created_by' => $request->user()->id,
        ]);

        return back();
    }

    public function update(Request $request, Tag $tag): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('tags', 'name')->ignore($tag->id)],
            'color_hex' => ['sometimes', 'required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Nama tag wajib diisi.',
            'name.max' => 'Nama tag maksimal 100 karakter.',
            'name.unique' => 'Nama tag sudah digunakan.',
            'color_hex.regex' => 'Format warna harus berupa kode hex yang valid.',
        ]);

        $updates = [];

        if (array_key_exists('name', $validated)) {
            $updates['name'] = trim($validated['name']);
        }

        if (array_key_exists('color_hex', $validated)) {
            $updates['color_hex'] = strtoupper($validated['color_hex']);
        }

        if (array_key_exists('is_active', $validated)) {
            $updates['is_active'] = (bool) $validated['is_active'];
        }

        $tag->update($updates);

        return back();
    }
}
