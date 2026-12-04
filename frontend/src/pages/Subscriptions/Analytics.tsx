import { SubscriptionsAnalyticsScreen } from '@/features/subscriptions/components/SubscriptionsAnalyticsScreen';
import type { SubscriptionsAnalyticsProps } from '@/features/subscriptions/hooks/useSubscriptionsAnalyticsPage';

export default function Analytics(props: SubscriptionsAnalyticsProps) {
  return <SubscriptionsAnalyticsScreen {...props} />;
}
