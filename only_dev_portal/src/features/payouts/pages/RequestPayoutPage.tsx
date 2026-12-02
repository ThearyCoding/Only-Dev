import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetEarningsSummaryQuery,
  useRequestPayoutMutation,
} from '@/features/payouts/api/payoutsApi';
import type { PaymentMethod } from '@/features/payouts/types';

const payoutSchema = z.object({
  amountUsd: z.coerce.number().min(1, 'Minimum payout is $1'),
  paymentMethod: z.enum(['bank_transfer', 'aba', 'paypal', 'manual']),
  accountDetails: z.string().min(3, 'Enter account details (e.g. ABA account or email)'),
});

type PayoutFormValues = z.infer<typeof payoutSchema>;

export function RequestPayoutPage() {
  const navigate = useNavigate();
  const { data: summary } = useGetEarningsSummaryQuery();
  const [requestPayout, { isLoading }] = useRequestPayoutMutation();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PayoutFormValues>({
    resolver: zodResolver(payoutSchema) as never,
    defaultValues: {
      amountUsd: 0,
      paymentMethod: 'aba',
      accountDetails: '',
    },
  });

  const paymentMethod = watch('paymentMethod');

  const onSubmit = async (values: PayoutFormValues) => {
    try {
      await requestPayout(values).unwrap();
      toast.success(`Submitted payout request for $${values.amountUsd}`);
      navigate('/payouts');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to submit payout request';
      toast.error(message);
    }
  };

  return (
    <FormPageLayout
      backTo="/payouts"
      backLabel="Back to Revenue & Payouts"
      title="Request Payout"
      description={`Available balance: $${(summary?.available_balance_usd ?? 0).toFixed(2)}`}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="payout-amount">Amount (USD)</Label>
          <Input
            id="payout-amount"
            type="number"
            step="0.01"
            min={1}
            max={summary?.available_balance_usd}
            {...register('amountUsd')}
          />
          {errors.amountUsd && (
            <p className="text-xs text-destructive">{errors.amountUsd.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Payment Method</Label>
          <Select
            value={paymentMethod}
            onValueChange={(val) =>
              setValue('paymentMethod', val as PaymentMethod, { shouldDirty: true })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="aba">ABA Bank</SelectItem>
              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
              <SelectItem value="paypal">PayPal</SelectItem>
              <SelectItem value="manual">Manual / Cash</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="payout-account">Account Details</Label>
          <Input
            id="payout-account"
            placeholder="ABA 001 234 567 — John Doe"
            {...register('accountDetails')}
          />
          {errors.accountDetails && (
            <p className="text-xs text-destructive">{errors.accountDetails.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/payouts')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Request
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
