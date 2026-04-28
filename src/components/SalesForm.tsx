"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { toast } from "sonner";
import {
  Banknote,
  Bike,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
  Smartphone,
  Wallet,
} from "lucide-react";

type SaleType = "standard" | "delivery";

const STANDARD_PAYMENT_METHODS = [
  "Efectivo",
  "Tarjeta Débito",
  "Tarjeta Crédito",
  "Transferencia",
];

const DELIVERY_PAYMENT_METHODS = [
  "Efectivo",
  "Transferencia",
  "Después con cierre de App",
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);

const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
};

export default function SalesForm() {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [amount, setAmount] = useState("");
  const [saleType, setSaleType] = useState<SaleType>("standard");
  const [paymentMethod, setPaymentMethod] = useState(STANDARD_PAYMENT_METHODS[0]);
  const [dailyTotal, setDailyTotal] = useState(0);
  const [isFetchingTotal, setIsFetchingTotal] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paymentMethods =
    saleType === "standard" ? STANDARD_PAYMENT_METHODS : DELIVERY_PAYMENT_METHODS;

  const fetchDailyTotal = async () => {
    setIsFetchingTotal(true);
    const { start, end } = getTodayRange();

    const { data, error } = await supabase
      .from("sales")
      .select("amount")
      .gte("created_at", start)
      .lt("created_at", end);

    setIsFetchingTotal(false);

    if (error) {
      toast.error(`No se pudo actualizar el total diario: ${error.message}`);
      console.error(error);
      return;
    }

    const total = (data ?? []).reduce(
      (sum, row) => sum + Number(row.amount ?? 0),
      0,
    );
    setDailyTotal(total);
  };

  useEffect(() => {
    fetchDailyTotal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaleTypeChange = (nextType: SaleType) => {
    setSaleType(nextType);
    setPaymentMethod(
      nextType === "standard"
        ? STANDARD_PAYMENT_METHODS[0]
        : DELIVERY_PAYMENT_METHODS[0],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const numericAmount = Number(amount);

    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Ingresa un monto válido mayor a 0.");
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.from("sales").insert([
      {
        amount: numericAmount,
        is_delivery: saleType === "delivery",
        payment_method: paymentMethod,
      },
    ]);

    setIsSubmitting(false);

    if (error) {
      toast.error(`No se pudo registrar la venta: ${error.message}`);
      console.error(error);
      return;
    }

    toast.success("Sale Recorded");
    setDailyTotal((currentTotal) => currentTotal + numericAmount);
    setAmount("");
    setSaleType("standard");
    setPaymentMethod(STANDARD_PAYMENT_METHODS[0]);
    void fetchDailyTotal();
  };

  return (
    <section className="box-border mx-auto flex min-h-screen w-[calc(100vw-32px)] max-w-xl flex-col gap-5 overflow-x-hidden py-5 sm:py-8">
      <div className="rounded-lg border border-emerald-400/50 bg-emerald-400 px-5 py-4 text-black shadow-lg shadow-emerald-950/30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-black uppercase tracking-wide">
              Daily Total
            </p>
            <p className="mt-1 text-3xl font-black tabular-nums min-[380px]:text-4xl">
              {formatCurrency(dailyTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={fetchDailyTotal}
            disabled={isFetchingTotal}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-black text-emerald-300 transition active:scale-95 disabled:opacity-70 min-[380px]:h-12 min-[380px]:w-12"
            aria-label="Actualizar total diario"
          >
            <RefreshCw
              className={`h-5 w-5 ${isFetchingTotal ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="box-border flex w-full max-w-full flex-1 flex-col gap-5 rounded-lg border border-white/15 bg-card p-5 text-card-foreground shadow-xl shadow-black/30 sm:p-6"
      >
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h1 className="text-2xl font-black tracking-tight">Quick Sale</h1>
            <div className="hidden items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm font-bold text-emerald-300 min-[460px]:flex">
              <CheckCircle2 className="h-4 w-4" />
              Ready
            </div>
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            Registro rápido para ventas de mostrador y apps.
          </p>
        </div>

        <div>
          <label
            htmlFor="amount"
            className="mb-2 block text-sm font-black uppercase tracking-wide text-white"
          >
            Amount
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-muted-foreground">
              $
            </span>
            <input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              autoComplete="off"
              className="h-20 w-full rounded-lg border-2 border-white/20 bg-background px-11 text-4xl font-black tabular-nums text-white outline-none transition placeholder:text-muted-foreground focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-white">
            <Wallet className="h-4 w-4" />
            Sale Type
          </div>
          <div className="grid w-full max-w-full grid-cols-2 gap-2 rounded-lg border border-white/15 bg-background p-2">
            <button
              type="button"
              onClick={() => handleSaleTypeChange("standard")}
              className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-2 text-sm font-black transition active:scale-[0.98] min-[420px]:flex-row min-[420px]:gap-2 min-[420px]:text-base ${
                saleType === "standard"
                  ? "bg-white text-black"
                  : "bg-card text-white hover:bg-muted"
              }`}
            >
              <Banknote className="h-5 w-5" />
              Standard
            </button>
            <button
              type="button"
              onClick={() => handleSaleTypeChange("delivery")}
              className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-2 text-sm font-black transition active:scale-[0.98] min-[420px]:flex-row min-[420px]:gap-2 min-[420px]:text-base ${
                saleType === "delivery"
                  ? "bg-white text-black"
                  : "bg-card text-white hover:bg-muted"
              }`}
            >
              <Bike className="h-5 w-5" />
              <span className="text-center leading-tight">Delivery App</span>
            </button>
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-white">
            <CreditCard className="h-4 w-4" />
            Payment Method
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {paymentMethods.map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`min-h-16 rounded-md border-2 px-4 text-left text-lg font-black transition active:scale-[0.98] ${
                  paymentMethod === method
                    ? "border-emerald-300 bg-emerald-300 text-black"
                    : "border-white/15 bg-background text-white hover:border-white/40"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-auto flex min-h-16 w-full items-center justify-center gap-3 rounded-lg bg-white px-5 text-xl font-black text-black transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin" />
              Recording
            </>
          ) : (
            <>
              <Smartphone className="h-6 w-6" />
              Record Sale
            </>
          )}
        </button>
      </form>
    </section>
  );
}
