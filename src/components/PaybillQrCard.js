'use client';

import { useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import QrCodeDisplay from '@/components/QrCodeDisplay';
import { MPESA_PAYBILL, MPESA_ACCOUNT_NUMBER } from '@/data/branches';
import { formatKsh } from '@/data/products';

/**
 * Displays the M-Pesa Paybill QR code along with Paybill (400200) and Account (1115252) copyable details.
 */
export default function PaybillQrCard({
  amount,
  paybillNumber = MPESA_PAYBILL,
  accountNumber = MPESA_ACCOUNT_NUMBER,
  compact = false,
}) {
  const [copiedField, setCopiedField] = useState('');

  const qrPayload = [
    'LIPA NA M-PESA PAYBILL',
    'Merchant: QUICKMATT SUPERMARKET',
    `Paybill: ${paybillNumber}`,
    `Account: ${accountNumber}`,
    amount ? `Amount: KSh ${Math.round(Number(amount))}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {}
  };

  return (
    <div
      className={`bg-green-50/70 border border-green-200 rounded-2xl ${
        compact ? 'p-3' : 'p-4'
      } flex flex-col sm:flex-row items-center gap-4 text-left`}
    >
      <div className="flex-shrink-0 bg-white p-2 rounded-2xl shadow-sm border border-green-200">
        <QrCodeDisplay
          value={qrPayload}
          size={compact ? 116 : 136}
          alt={`M-Pesa Paybill ${paybillNumber} Account ${accountNumber} QR Code`}
          darkColor="#065F46"
        />
      </div>

      <div className="flex-1 space-y-2 w-full">
        <div>
          <span className="inline-block bg-[#009639] text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
            Scan Paybill QR
          </span>
          <h5 className="font-black text-xs sm:text-sm text-gray-900 mt-1">
            Lipa na M-Pesa &bull; QUICKMATT SUPERMARKET
          </h5>
          <p className="text-[11px] text-gray-600">
            Scan with your phone or pay via M-Pesa &rarr; Lipa na M-Pesa &rarr; <strong>Paybill</strong>.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy('paybill', paybillNumber)}
            className="flex items-center justify-between gap-1.5 bg-white hover:bg-green-100/60 border border-green-200 rounded-xl px-2.5 py-1.5 transition-colors"
          >
            <div className="text-left">
              <span className="block text-[9px] uppercase font-bold text-gray-500">Paybill No.</span>
              <span className="font-mono font-black text-xs text-gray-900">{paybillNumber}</span>
            </div>
            {copiedField === 'paybill' ? (
              <FiCheck className="w-3.5 h-3.5 text-[#009639]" />
            ) : (
              <FiCopy className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('account', accountNumber)}
            className="flex items-center justify-between gap-1.5 bg-white hover:bg-green-100/60 border border-green-200 rounded-xl px-2.5 py-1.5 transition-colors"
          >
            <div className="text-left">
              <span className="block text-[9px] uppercase font-bold text-gray-500">Account No.</span>
              <span className="font-mono font-black text-xs text-gray-900">{accountNumber}</span>
            </div>
            {copiedField === 'account' ? (
              <FiCheck className="w-3.5 h-3.5 text-[#009639]" />
            ) : (
              <FiCopy className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
        </div>

        {amount ? (
          <p className="text-[11px] font-bold text-gray-700">
            Amount to Pay: <span className="text-[#E31E24] font-black">{formatKsh(amount)}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}

