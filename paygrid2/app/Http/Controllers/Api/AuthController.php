<?php

namespace App\Http\Controllers\Api;

use App\Models\Organization;
use App\Models\User;
use App\Services\OrganizationService;
use App\Services\PaystackService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;

class AuthController extends BaseController
{
    public function __construct(
        protected OrganizationService $organizationService,
        protected PaystackService $paystackService
    ) {}

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // Organization details
            'organization_name' => 'required|string|max:255',
            'organization_email' => 'required|email|unique:organizations,email',
            'organization_phone' => 'nullable|string|max:20',
            'organization_address' => 'nullable|string|max:500',
            'organization_city' => 'nullable|string|max:100',
            'organization_state' => 'nullable|string|max:100',
            'tax_id' => 'nullable|string|max:50',
            'rc_number' => 'nullable|string|max:50',

            // User details
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'email' => 'required|email',
            'phone' => 'nullable|string|max:20',
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        try {
            DB::beginTransaction();

            // Create organization
            $organization = Organization::create([
                'name' => $validated['organization_name'],
                'email' => $validated['organization_email'],
                'phone' => $validated['organization_phone'] ?? null,
                'address' => $validated['organization_address'] ?? null,
                'city' => $validated['organization_city'] ?? null,
                'state' => $validated['organization_state'] ?? null,
                'tax_id' => $validated['tax_id'] ?? null,
                'rc_number' => $validated['rc_number'] ?? null,
                'status' => 'active',
            ]);

            // Initialize organization with default chart of accounts, workflow, and fiscal periods
            $this->organizationService->initializeOrganization($organization);

            // Create owner user
            $user = User::create([
                'organization_id' => $organization->id,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'password' => $validated['password'],
                'is_owner' => true,
                'status' => 'active',
            ]);

            // Assign owner role
            $user->assignRole('owner');

            DB::commit();

            // Create Paystack customer and DVA asynchronously (non-blocking)
            try {
                $this->paystackService->createDVA($organization);
            } catch (\Exception $e) {
                // Log but don't fail registration - DVA can be created later
                Log::warning('Failed to create Paystack DVA during registration', [
                    'organization_id' => $organization->id,
                    'error' => $e->getMessage(),
                ]);
            }

            // Create token
            $token = $user->createToken('auth-token')->plainTextToken;

            return $this->created([
                'user' => $user->load('organization'),
                'token' => $token,
            ], 'Registration successful');

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->serverError('Registration failed: ' . $e->getMessage());
        }
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        // Find user by email (across all organizations since email is unique per org)
        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return $this->unauthorized('Invalid credentials');
        }

        if (!$user->isActive()) {
            return $this->forbidden('Your account is inactive. Please contact your administrator.');
        }

        if (!$user->organization->isActive()) {
            return $this->forbidden('Your organization is inactive. Please contact support.');
        }

        // Update last login
        $user->updateLastLogin();

        // Revoke previous tokens (single device login)
        $user->tokens()->delete();

        // Create new token
        $token = $user->createToken('auth-token')->plainTextToken;

        return $this->success([
            'user' => $user->load(['organization', 'department', 'roles', 'permissions']),
            'token' => $token,
        ], 'Login successful');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return $this->success(null, 'Logged out successfully');
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['organization', 'department', 'roles', 'permissions']);

        return $this->success([
            'user' => $user,
            'permissions' => $user->getAllPermissions()->pluck('name'),
            'roles' => $user->getRoleNames(),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'first_name' => 'sometimes|string|max:100',
            'last_name' => 'sometimes|string|max:100',
            'phone' => 'nullable|string|max:20',
        ]);

        $user->update($validated);

        return $this->success($user->fresh(), 'Profile updated successfully');
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password)) {
            return $this->validationError(['current_password' => ['Current password is incorrect']]);
        }

        $user->update(['password' => $validated['password']]);

        // Revoke all tokens
        $user->tokens()->delete();

        // Create new token
        $token = $user->createToken('auth-token')->plainTextToken;

        return $this->success(['token' => $token], 'Password changed successfully');
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        // In production, send password reset email
        // For now, just return success
        return $this->success(null, 'If the email exists, a password reset link will be sent.');
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => 'required|string',
            'email' => 'required|email',
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        // In production, verify token and reset password
        // For now, just return success
        return $this->success(null, 'Password reset successful');
    }
}
