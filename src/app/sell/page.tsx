'use client';

import React, { useState } from 'react';
import {
  INITIAL_MOCK_ORDERS,
  ORDER_COLUMNS,
  type MockOrder,
} from '@/lib/mock/sell';

export default function SellerToolsPage() {
  const [yarn, setYarn] = useState(300);
  const [materials, setMaterials] = useState(50);
  const [packaging, setPackaging] = useState(30);
  const [hours, setHours] = useState(4);
  const [rate, setRate] = useState(100);
  const [feePct, setFeePct] = useState(8);
  const [marginPct, setMarginPct] = useState(20);

  const [orders, setOrders] = useState<MockOrder[]>(INITIAL_MOCK_ORDERS);

  const matCost = yarn + materials + packaging;
  const labourCost = hours * rate;
  const totalCost = matCost + labourCost;
  const divisor = 1 - (feePct + marginPct) / 100;
  const suggestedPrice = divisor > 0 ? totalCost / divisor : 0;

  const matWidth = suggestedPrice > 0 ? (matCost / suggestedPrice) * 100 : 0;
  const labourWidth = suggestedPrice > 0 ? (labourCost / suggestedPrice) * 100 : 0;
  const profitWidth =
    suggestedPrice > 0 ? ((suggestedPrice - totalCost) / suggestedPrice) * 100 : 0;

  const advanceOrder = (id: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id && o.status < 2
          ? { ...o, status: (o.status + 1) as 0 | 1 | 2 }
          : o
      )
    );
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
          <span className="tag bg-pink text-xs">Price your makes</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Seller tools
        </h1>
      </div>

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
      <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink mt-2">
        Orders
      </h2>
      <div className="g3">
        {ORDER_COLUMNS.map((col, colIdx) => (
          <div
            key={col.title}
            className={`c ${col.bg} p-4 flex flex-col gap-3 min-h-[140px]`}
          >
            <h3 className="font-display font-bold text-lg">{col.title}</h3>
            {orders
              .filter((o) => o.status === colIdx)
              .map((o) => (
                <div
                  key={o.id}
                  className="c bg-card shadow-[3px_3px_0_#2A2528] p-3 flex justify-between items-center gap-2"
                >
                  <span className="text-sm font-bold text-ink">{o.name}</span>
                  {colIdx < 2 && (
                    <button
                      type="button"
                      onClick={() => advanceOrder(o.id)}
                      className="tb text-xs px-3 py-0.5 min-h-[34px]"
                    >
                      Next →
                    </button>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
