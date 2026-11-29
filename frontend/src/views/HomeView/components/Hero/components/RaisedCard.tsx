import { useExchangeRate } from "@providers/ExchangeRateProvider";
import { formatAsCurrency, formatAsNumber } from "@utils/text";
import Skeleton from "react-loading-skeleton";

export interface RaisedCardProps {
  raised?: number;
  donations?: number;
  loading?: boolean;
}

export default function RaisedCard(props: RaisedCardProps) {
  const { raised, donations, loading = false } = props;
  const { locale, currency } = useExchangeRate();
  return (
    <div className="border-border-light bg-dark-amethyst-950 flex w-full flex-col justify-center rounded-3xl border p-9 px-10 shadow-xl lg:w-1/2">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="relative flex size-4">
          <span className="bg-heading-pink absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
          <span className="bg-heading-pink relative inline-flex size-4 rounded-full" />
        </span>
        <span className="font-heading text-muted text-sm font-bold tracking-widest uppercase">
          Total Raised ({currency})
        </span>
      </div>

      {/* Total raised */}
      <div className="font-heading text-heading-blue text-4xl font-black tracking-tight tabular-nums [text-shadow:0_0_30px_rgb(54_196_252/0.4)] sm:text-5xl md:text-7xl">
        {loading ? (
          <Skeleton inline />
        ) : (
          formatAsCurrency(raised, { locale, currency })
        )}
      </div>

      <div className="mt-5 flex gap-10 border-t border-white/10 pt-3">
        {/* Donations count */}
        <div>
          <div className="font-heading text-3xl font-black tabular-nums">
            {loading ? <Skeleton inline /> : formatAsNumber(donations)}
          </div>
          <div className="font-heading text-muted mt-1 text-xs font-bold tracking-wider uppercase">
            Donations
          </div>
        </div>
      </div>
    </div>
  );
}
