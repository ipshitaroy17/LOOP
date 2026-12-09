'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { ORDER_COLUMNS } from '@/lib/mock/sell';
import {
  addSellerOrderAction,
  advanceSellerOrderAction,
  saveSellerPricingAction,
  type SellerOrder,
  type SellerPricing,
} from './actions';

interface SellClientProps {
  authenticated: boolean;
  initialPricing: SellerPricing;
  initialOrders: SellerOrder[];
}

export default function SellClient({
  authenticated,
  initialPricing,
  initialOrders,
}: SellClientProps) {
  const [yarn, setYarn] = useState(initialPricing.yarn);
  const [materials, setMaterials] = useState(initialPricing.materials);
  const [packaging, setPackaging] = useState(initialPricing.packaging);
  const [hours, setHours] = useState(initialPricing.hours);
  const [rate, setRate] = useState(initialPricing.rate);
  const [feePct, setFeePct] = useState(initialPricing.feePct);
  const [marginPct, setMarginPct] = useState(initialPricing.marginPct);

  const [orders, setOrders] = useState<SellerOrder[]>(initialOrders);
  const [newOrderName, setNewOrderName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const matCost = yarn + materials + packaging;
  const labourCost = hours * rate;
  const totalCost = matCost + labourCost;
  const divisor = 1 - (feePct + marginPct) / 100;
  const suggestedPrice = divisor > 0 ? totalCost / divisor : 0;

  const matWidth = suggestedPrice > 0 ? (matCost / suggestedPrice) * 100 : 0;
  const labourWidth = suggestedPrice > 0 ? (labourCost / suggestedPrice) * 100 : 0;
  const profitWidth =
    suggestedPrice > 0 ? ((suggestedPrice - totalCost) / suggestedPrice) * 100 : 0;

  const handleSavePricing = () => {
    setStatusMsg(null);
    startTransition(async () => {
      const res = await saveSellerPricingAction({
        yarn,
        materials,
        packaging,
        hours,
        rate,
        feePct,
        marginPct,
      });
      setStatusMsg(res.success ? 'Pricing saved' : res.error || 'Failed to save');
      setTimeout(() => setStatusMsg(null), 2200);
    });
  };

  const handleAddOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderName.trim()) return;
    setStatusMsg(null);

    startTransition(async () => {
      const res = await addSellerOrderAction(newOrderName.trim());
      if (!res.success || !res.order) {
        setStatusMsg(res.error || 'Could not add order.');
        return;
      }
      setOrders((prev) => [res.order!, ...prev]);
      setNewOrderName('');
    });
  };

  const handleAdvanceOrder = (id: string) => {
    startTransition(async () => {
      const res = await advanceSellerOrderAction(id);
      if (!res.success || res.status === undefined) {
        setStatusMsg(res.error || 'Could not update order.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: res.status! } : o))
      );
    });
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Studio</span>
          <span className="tag bg-pink text-xs">Price your makes</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Seller tools
        </h1>
      </div>

      {statusMsg && (
        <span className="tag bg-sage text-xs self-start">{statusMsg}</span>
      )}

      {/* Pricing Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="c bg-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {[
            ['Yarn cost', yarn, setYarn],
            ['Other materials', materials, setMaterials],
            ['Packaging', packaging, setPackaging],
            ['Hours spent', hours, setHours],
            ['Your hourly rate', rate, setRate],
            ['Platform fee %', feePct, setFeePct],
            ['Profit margin %', marginPct, setMarginPct],
          ].map(([label, val, setter]) => (
            <div key={label as string}>
              <label className="font-display font-bold text-xs block mb-1">
                {label as string}
              </label>
              <input
                type="number"
                min={0}
                value={val as number}
                onChange={(e) => (setter as (v: number) => void)(Number(e.target.value) || 0)}
                className="in min-h-[44px] py-2"
              />
            </div>
          ))}
          {authenticated && (
            <div className="sm:col-span-2 pt-1">
              <button
                type="button"
                disabled={isPending}
                onClick={handleSavePricing}
                className="bt bg-sage text-sm px-5 py-2 min-h-[42px]"
              >
                Save pricing defaults
              </button>
            </div>
          )}
        </div>

        <div className="c bg-lilac p-6 flex flex-col gap-3">
          <h2 className="font-display font-bold text-2xl">Suggested price</h2>
          <div className="font-display font-bold text-5xl sm:text-6xl text-ink">
            {suggestedPrice.toFixed(0)}
          </div>

          <div className="h-6 border-3 border-ink rounded-full bg-card overflow-hidden flex">
            <div style={{ width: `${matWidth}%` }} className="bg-pink h-full" />
            <div style={{ width: `${labourWidth}%` }} className="bg-butter h-full" />
            <div style={{ width: `${profitWidth}%` }} className="bg-sage h-full" />
          </div>

          <p className="text-sm font-medium text-ink">
            {divisor > 0
              ? `Materials ${matCost.toFixed(0)}, labour ${labourCost.toFixed(
                  0
                )}, fees & profit ${(suggestedPrice - totalCost).toFixed(0)}`
              : 'Fee plus margin must stay under 100%'}
          </p>

          <span className="tag bg-card text-xs self-start">
            Estimate only. Check your market.
          </span>
        </div>
      </div>

      {/* Orders Kanban */}
      <div className="flex items-center justify-between flex-wrap gap-3 mt-2">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink">
          Orders
        </h2>
        {authenticated ? (
          <form onSubmit={handleAddOrder} className="flex gap-2">
            <input
              value={newOrderName}
              onChange={(e) => setNewOrderName(e.target.value)}
              placeholder="New order (e.g. Bunny x2)"
              aria-label="New order name"
              className="in min-h-[42px] py-1.5 text-sm"
            />
            <button type="submit" disabled={isPending} className="bt bg-sage px-4 min-h-[42px] text-sm">
              Add
            </button>
          </form>
        ) : (
          <Link href="/login?redirect=/sell" className="text-xs font-bold underline">
            Sign in to track your orders →
          </Link>
        )}
      </div>

      <div className="g3">
        {ORDER_COLUMNS.map((col, colIdx) => {
          const colOrders = orders.filter((o) => o.status === colIdx);
          return (
            <div
              key={col.title}
              className={`c ${col.bg} p-4 flex flex-col gap-3 min-h-[140px]`}
            >
              <h3 className="font-display font-bold text-lg">{col.title}</h3>
              {colOrders.length > 0 ? (
                colOrders.map((o) => (
                  <div
                    key={o.id}
                    className="c bg-card shadow-[3px_3px_0_#2A2528] p-3 flex justify-between items-center gap-2"
                  >
                    <span className="text-sm font-bold text-ink">{o.name}</span>
                    {colIdx < 2 && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleAdvanceOrder(o.id)}
                        className="tb text-xs px-3 py-0.5 min-h-[34px]"
                      >
                        Next →
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-ink/60">No orders here.</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
