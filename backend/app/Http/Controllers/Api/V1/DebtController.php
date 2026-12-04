<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Couple;
use App\Models\DebtPayment;
use App\Models\DebtRecord;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rule;

class DebtController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $couple = $this->couple($user);
        $records = DebtRecord::where('couple_id', $couple->id)->with(['creator', 'payments.creator'])->latest()->get();
        $debts = $records->map(fn (DebtRecord $debt) => $this->debtPayload($debt));
        $approvals = [];

        foreach ($records as $debt) {
            if ($debt->approval_status === 'pending' && $debt->created_by !== $user->id) {
                $approvals[] = ['type' => 'debt', 'id' => $debt->public_id, 'name' => $debt->name, 'creditor' => $debt->creditor, 'due_on' => $debt->due_on?->format('Y-m-d'), 'notes' => $debt->notes, 'amount_cents' => $debt->amount_cents, 'requested_by' => $debt->creator?->name, 'created_at' => $debt->created_at];
            }
            foreach ($debt->payments as $payment) {
                if ($payment->approval_status === 'pending' && $payment->created_by !== $user->id) {
                    $approvals[] = ['type' => 'payment', 'id' => $payment->public_id, 'debt_id' => $debt->public_id, 'name' => $debt->name, 'creditor' => $debt->creditor, 'amount_cents' => $payment->amount_cents, 'paid_on' => $payment->paid_on?->format('Y-m-d'), 'notes' => $payment->note, 'requested_by' => $payment->creator?->name, 'created_at' => $payment->created_at];
                }
            }
        }

        $approved = $records->where('approval_status', 'approved');
        $principal = $approved->sum('amount_cents');
        $paid = $approved->sum(fn (DebtRecord $debt) => $debt->payments->where('approval_status', 'approved')->sum('amount_cents'));

        return response()->json(['data' => [
            'debts' => $debts->values(),
            'pending_approvals' => $approvals,
            'totals' => ['principal_cents' => $principal, 'paid_cents' => $paid, 'remaining_cents' => max(0, $principal - $paid), 'progress' => $principal > 0 ? (int) round($paid / $principal * 100) : 0],
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $couple = $this->couple($user);
        $partner = $this->partner($couple, $user);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'creditor' => ['nullable', 'string', 'max:120'],
            'amount_cents' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'due_on' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $debt = DebtRecord::create($data + ['couple_id' => $couple->id, 'created_by' => $user->id, 'approval_status' => 'pending']);
        $this->notify($partner, $user->name.' asked you to approve a debt', $debt->name.' · '.$this->money($debt->amount_cents));

        return response()->json(['data' => $this->debtPayload($debt->load('creator', 'payments.creator')), 'message' => 'Debt sent to your partner for approval.'], 201);
    }

    public function payment(Request $request, string $debtId): JsonResponse
    {
        $user = $request->user();
        $couple = $this->couple($user);
        $partner = $this->partner($couple, $user);
        $debt = DebtRecord::where('couple_id', $couple->id)->where('public_id', $debtId)->with('payments')->firstOrFail();
        abort_unless($debt->approval_status === 'approved', 409, 'This debt must be approved before recording a payment.');
        $data = $request->validate(['amount_cents' => ['required', 'integer', 'min:1', 'max:999999999999'], 'paid_on' => ['nullable', 'date'], 'note' => ['nullable', 'string', 'max:240']]);
        $alreadyRequested = $debt->payments->whereIn('approval_status', ['approved', 'pending'])->sum('amount_cents');
        abort_if($alreadyRequested + $data['amount_cents'] > $debt->amount_cents, 422, 'This payment is greater than the remaining debt.');

        $payment = $debt->payments()->create($data + ['paid_on' => $data['paid_on'] ?? now()->toDateString(), 'created_by' => $user->id, 'approval_status' => 'pending']);
        $this->notify($partner, $user->name.' asked you to approve a payment', $debt->name.' · '.$this->money($payment->amount_cents));

        return response()->json(['data' => $this->debtPayload($debt->fresh()->load('creator', 'payments.creator')), 'message' => 'Payment sent to your partner for approval.'], 201);
    }

    public function review(Request $request, string $type, string $id): JsonResponse
    {
        abort_unless(in_array($type, ['debt', 'payment'], true), 404);
        $user = $request->user();
        $couple = $this->couple($user);
        $decision = $request->validate(['decision' => ['required', Rule::in(['approved', 'rejected'])]])['decision'];

        if ($type === 'debt') {
            $record = DebtRecord::where('couple_id', $couple->id)->where('public_id', $id)->firstOrFail();
        } else {
            $record = DebtPayment::whereHas('debt', fn ($query) => $query->where('couple_id', $couple->id))->where('public_id', $id)->firstOrFail();
        }

        abort_if($record->created_by === $user->id, 403, 'You cannot approve your own request.');
        abort_unless($record->approval_status === 'pending', 409, 'This request has already been reviewed.');
        $record->update(['approval_status' => $decision, 'reviewed_by' => $user->id, 'reviewed_at' => now()]);

        return response()->json(['data' => ['id' => $record->public_id, 'approval_status' => $decision], 'message' => $decision === 'approved' ? 'Approved and added to your shared tracker.' : 'Request declined.']);
    }

    private function couple(User $user): Couple
    {
        return $user->couples()->with('members')->firstOrFail();
    }

    private function partner(Couple $couple, User $user): User
    {
        $partner = $couple->members->first(fn (User $member) => $member->id !== $user->id);
        abort_unless($partner, 422, 'Pair your account with your partner before adding shared debts.');

        return $partner;
    }

    private function debtPayload(DebtRecord $debt): array
    {
        return [
            'id' => $debt->public_id,
            'name' => $debt->name,
            'creditor' => $debt->creditor,
            'amount_cents' => $debt->amount_cents,
            'due_on' => $debt->due_on?->format('Y-m-d'),
            'notes' => $debt->notes,
            'approval_status' => $debt->approval_status,
            'created_by' => $debt->creator?->public_id,
            'created_by_name' => $debt->creator?->name,
            'payments' => $debt->payments->map(fn (DebtPayment $payment) => [
                'id' => $payment->public_id,
                'amount_cents' => $payment->amount_cents,
                'paid_on' => $payment->paid_on?->format('Y-m-d'),
                'note' => $payment->note,
                'approval_status' => $payment->approval_status,
                'created_by' => $payment->creator?->public_id,
                'created_by_name' => $payment->creator?->name,
            ])->values(),
            'paid_cents' => $debt->payments->where('approval_status', 'approved')->sum('amount_cents'),
            'remaining_cents' => max(0, $debt->amount_cents - $debt->payments->where('approval_status', 'approved')->sum('amount_cents')),
        ];
    }

    private function notify(User $partner, string $title, string $body): void
    {
        if (! $partner->expo_push_token) {
            return;
        }

        try {
            Http::timeout(3)->post('https://exp.host/--/api/v2/push/send', [
                'to' => $partner->expo_push_token,
                'title' => $title,
                'body' => $body,
                'sound' => 'default',
                'data' => ['kind' => 'debt_approval'],
            ]);
        } catch (\Throwable) {
            // The pending approval remains visible in-app if push delivery is unavailable.
        }
    }

    private function money(int $cents): string
    {
        return 'KES '.number_format($cents / 100, 2);
    }
}
