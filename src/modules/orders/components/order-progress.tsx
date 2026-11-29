import type { OrderStatus } from '@nat/contracts/enums';
import { ProgressSteps, StoppedNotice } from '@/shared/ui/progress-steps';
import { ORDER_FLOW, ORDER_STATUS } from '../types/labels';

/** Where the order is on its path. Ready-made orders skip the making steps. */
export function OrderProgress({ status, skipMaking }: { status: OrderStatus; skipMaking: boolean }) {
  if (status === 'cancelled') return <StoppedNotice>This order was cancelled.</StoppedNotice>;

  const steps = ORDER_FLOW.filter((step) => !(skipMaking && (step === 'in_production' || step === 'quality_check')));
  return (
    <ProgressSteps
      label="Order progress"
      steps={steps.map((step) => ORDER_STATUS[step].label)}
      current={steps.indexOf(status)}
      complete={status === 'delivered'}
    />
  );
}
