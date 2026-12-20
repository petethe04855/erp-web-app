"use client";

import React, { useState } from "react";
import {
  CreateExpensePayload,
  EXPENSE_CATEGORIES,
  EXPENSE_CHANNELS,
  INCOME_CATEGORIES,
  ScanResponse,
  UploadKind,
} from "@/lib/types";
import { buildInitialPayload } from "@/lib/payload";
import { isPdfUrl } from "@/lib/files";
import { SlipPreview } from "./SlipPreview";
import {
  CheckCircle2,
  RotateCcw,
  ZoomIn,
  X,
  Store,
  Calendar,
  Tag,
  Hash,
  FileText,
  DollarSign,
  Package,
  Layers,
  User,
} from "lucide-react";
import { getSlipFullUrl } from "@/lib/api";

interface ReceiptReviewFormProps {
  initialData: ScanResponse;
  localPreviewUrl: string;
  /** The local file is a PDF (shown as a document, opened in a viewer). */
  isPdf?: boolean;
  fileName?: string;
  /** Unsaved edits to start from (e.g. coming back to this card). */
  draft?: CreateExpensePayload;
  /** Reports every edit, so "save all" can use what the user changed. */
  onChange?: (data: CreateExpensePayload) => void;
  /** Label of the secondary button (default "ถ่ายใหม่"). */
  secondaryLabel?: string;
  /** Save error shown above the actions. */
  error?: string;
  userName?: string;
  kind?: UploadKind;
  onSubmit: (data: CreateExpensePayload) => Promise<void>;
  onRetake: () => void;
  isSaving: boolean;
}

const REVIEW_COPY = {
  expense: {
    categoryLabel: "หมวดหมู่ค่าใช้จ่าย",
    channelLabel: "ช่องทาง",
    vendorLabel: "ร้านค้า / ผู้รับเงิน",
    vendorPlaceholder: "เช่น ร้านค้า หรือ บริษัท",
    productLabel: "สินค้า / รายการสิ่งของ",
    productPlaceholder: "เช่น กล่องพัสดุ เบอร์ 2A, สก็อตเทปใส",
    submitLabel: "ยืนยันบันทึกค่าใช้จ่าย",
  },
  income: {
    categoryLabel: "หมวดหมู่รายรับ",
    channelLabel: "ช่องทางการรับเงิน",
    vendorLabel: "ลูกค้า / ผู้ชำระเงิน",
    vendorPlaceholder: "เช่น ชื่อลูกค้า หรือแพลตฟอร์ม",
    productLabel: "รายการ / คำอธิบายรายรับ",
    productPlaceholder: "เช่น ยอดขายล็อต 15, ค่าส่งลูกค้า",
    submitLabel: "ยืนยันบันทึกรายรับ",
  },
} as const;

export function ReceiptReviewForm({
  initialData,
  localPreviewUrl,
  isPdf,
  fileName,
  draft,
  onChange,
  secondaryLabel = "ถ่ายใหม่",
  error,
  userName = "ผู้ใช้งานระบบ",
  kind = "expense",
  onSubmit,
  onRetake,
  isSaving,
}: ReceiptReviewFormProps) {
  const copy = REVIEW_COPY[kind];
  const categories = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [formData, setFormDataState] = useState<CreateExpensePayload>(
    () => draft ?? buildInitialPayload(initialData, kind, userName),
  );
  const setFormData = (next: CreateExpensePayload) => {
    setFormDataState(next);
    onChange?.(next);
  };

  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const slipDisplayUrl = localPreviewUrl || getSlipFullUrl(initialData.slip_url);
  const slipIsPdf = isPdf ?? isPdfUrl(initialData.slip_url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4">
      {/* Lightbox / Zoom modal */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-slate-800"
          >
            <X className="w-6 h-6" />
          </button>
          <div onClick={(e) => slipIsPdf && e.stopPropagation()} className="contents">
            <SlipPreview
              url={slipDisplayUrl}
              isPdf={slipIsPdf}
              variant="contain"
              alt="Receipt Zoom"
              fileName={fileName}
            />
          </div>
        </div>
      )}

      {/* Slip Thumbnail Banner & Zoom Trigger */}
      <div className="relative w-full h-32 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 group shadow-sm">
        <SlipPreview
          url={slipDisplayUrl}
          isPdf={slipIsPdf}
          alt="Receipt Thumbnail"
          fileName={fileName}
          className="filter brightness-95 group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
              AI สแกนสำเร็จ
            </span>
            <span className="text-xs font-medium text-white/95 truncate max-w-[150px]">
              {formData.vendor || "สลิป / ใบเสร็จ"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsZoomOpen(true)}
            className="flex items-center space-x-1 text-xs text-white bg-slate-900/60 hover:bg-slate-900/80 px-2.5 py-1 rounded-lg backdrop-blur-md transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>{slipIsPdf ? "เปิดดู PDF" : "ดูภาพขยาย"}</span>
          </button>
        </div>
      </div>

      {/* Main Review Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        {/* Total Amount Big Input */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">
            ยอดเงินสุทธิ (บาท) <span className="text-red-600">*</span>
          </label>
          <div className="flex items-center justify-center space-x-1.5 mt-1">
            <span className="text-2xl font-bold text-blue-600/70 font-mono">฿</span>
            <input
              type="number"
              step="0.01"
              required
              value={formData.amount || ""}
              onChange={(e) =>
                setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })
              }
              className="w-48 text-center text-3xl font-extrabold text-blue-600 bg-transparent border-b-2 border-slate-300 focus:outline-none focus:border-blue-600 transition-colors font-mono"
            />
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Date */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>วันที่ <span className="text-red-600">*</span></span>
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              <span>{copy.categoryLabel}</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Channel */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>{copy.channelLabel}</span>
            </label>
            <select
              value={formData.channel}
              onChange={(e) =>
                setFormData({ ...formData, channel: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            >
              {EXPENSE_CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          {/* Vendor */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Store className="w-3.5 h-3.5 text-slate-500" />
              <span>{copy.vendorLabel}</span>
            </label>
            <input
              type="text"
              value={formData.vendor}
              placeholder={copy.vendorPlaceholder}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            />
          </div>

          {/* Invoice / Order Ref */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Hash className="w-3.5 h-3.5 text-slate-500" />
              <span>เลขที่คำสั่งซื้อ / อ้างอิง</span>
            </label>
            <input
              type="text"
              value={formData.invoice_ref}
              placeholder="Order ID / เลขที่บิล"
              onChange={(e) =>
                setFormData({ ...formData, invoice_ref: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            />
          </div>

          {/* Product Summary */}
          <div>
            <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
              <Package className="w-3.5 h-3.5 text-slate-500" />
              <span>{copy.productLabel} <span className="text-red-600">*</span></span>
            </label>
            <input
              type="text"
              required
              value={formData.product_name}
              placeholder={copy.productPlaceholder}
              onChange={(e) =>
                setFormData({ ...formData, product_name: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
            />
          </div>
        </div>

        {/* Itemized Description */}
        <div>
          <label className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5 mb-1">
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>รายละเอียดสินค้า / หมายเหตุ</span>
          </label>
          <textarea
            rows={2}
            value={formData.description}
            placeholder="รายละเอียดและราคาสินค้าแต่ละรายการ"
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 bg-white transition-shadow"
          />
        </div>

        {/* User Attribution */}
        <div className="flex items-center space-x-1.5 text-xs text-slate-600 pt-1">
          <User className="w-3.5 h-3.5 text-slate-400" />
          <span>บันทึกโดย:</span>
          <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-[#06C755]" />
            <span>{formData.created_by}</span>
          </span>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700">
            บันทึกไม่สำเร็จ: {error}
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-blue-600/20 flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4 text-white/95" />
            <span>{isSaving ? "กำลังบันทึกข้อมูล..." : copy.submitLabel}</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={onRetake}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-medium text-sm flex items-center justify-center space-x-1.5 transition-all shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>{secondaryLabel}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
