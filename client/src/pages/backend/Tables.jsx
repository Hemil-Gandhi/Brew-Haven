import React, { useState, useEffect, useRef } from 'react';
import useAppStore from '../../store/useAppStore';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Plus, X, Table as TableIcon, Layers, Loader2, QrCode, Download, Printer, Copy, Check } from 'lucide-react';

const getTableOrderUrl = (table) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/self-ordering/${encodeURIComponent(table.number)}/${table._id ? table._id.slice(-6) : 'qr'}`;
};

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const Tables = () => {
  const { tables, floors, fetchTables, fetchFloors, createTable, updateTable } = useAppStore();
  const [loading, setLoading] = useState(() => tables.length === 0);
  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [qrTable, setQrTable] = useState(null);
  const [showAllQrs, setShowAllQrs] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const qrCanvasWrapperRef = useRef(null);

  const [formData, setFormData] = useState({
    number: '',
    floorId: '',
    seats: 2,
    isActive: true,
    appointmentResource: ''
  });

  useEffect(() => {
    let active = true;
    Promise.all([fetchTables(), fetchFloors()]).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [fetchTables, fetchFloors]);

  const sortedTables = [...tables].sort((a, b) =>
    String(a.number).localeCompare(String(b.number), undefined, { numeric: true })
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingTable) {
      await updateTable(editingTable._id, formData);
    } else {
      await createTable(formData);
    }
    setShowModal(false);
    setEditingTable(null);
    setFormData({ number: '', floorId: '', seats: 2, isActive: true, appointmentResource: '' });
  };

  const handleEdit = (table) => {
    setEditingTable(table);
    setFormData({ ...table, floorId: table.floorId?._id || table.floorId });
    setShowModal(true);
  };

  const handleCopyUrl = async (table) => {
    try {
      await navigator.clipboard.writeText(getTableOrderUrl(table));
      setCopiedId(table._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleDownloadQrCard = (table) => {
    const sourceCanvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    if (!sourceCanvas) return;

    const width = 640;
    const height = 860;
    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = width;
    cardCanvas.height = height;
    const ctx = cardCanvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Top dark espresso header band
    ctx.fillStyle = '#1E1510';
    ctx.fillRect(0, 0, width, 165);

    // Gold accent bar
    ctx.fillStyle = '#C89B5E';
    ctx.fillRect(0, 165, width, 10);

    // Brand text
    ctx.fillStyle = '#E7C37F';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BREW HAVEN • PREMIUM CAFÉ', width / 2, 68);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`TABLE ${table.number}`, width / 2, 126);

    // Sub-badge
    const floorLabel = `${table.floorId?.name || 'Dining Area'}  •  ${table.seats || 2} Seats`;
    ctx.fillStyle = '#64748B';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(floorLabel, width / 2, 226);

    // QR frame
    const qrSize = 360;
    const frameX = (width - (qrSize + 48)) / 2;
    const frameY = 264;
    ctx.strokeStyle = '#EFE5D3';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#FAF7F2';
    drawRoundedRect(ctx, frameX, frameY, qrSize + 48, qrSize + 48, 28);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(sourceCanvas, frameX + 24, frameY + 24, qrSize, qrSize);

    // Footer CTA
    ctx.fillStyle = '#1E1510';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Scan to View Menu & Order', width / 2, 742);

    ctx.fillStyle = '#9C6B35';
    ctx.font = '500 18px sans-serif';
    ctx.fillText('Point your phone camera at the QR code above', width / 2, 782);

    const link = document.createElement('a');
    link.download = `brewhaven-table-${String(table.number).replace(/\s+/g, '-')}-qr.png`;
    link.href = cardCanvas.toDataURL('image/png');
    link.click();
  };

  const handlePrintQrSheet = () => {
    document.body.classList.add('print-qr-mode');
    const cleanup = () => {
      document.body.classList.remove('print-qr-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Fallback cleanup if browser suppresses afterprint
    setTimeout(cleanup, 1500);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-800">Restaurant Tables</h3>
        <div className="flex items-center gap-2.5">
          {sortedTables.length > 0 && (
            <button
              onClick={() => setShowAllQrs(true)}
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold text-sm flex items-center space-x-2 transition-all shadow-sm"
            >
              <QrCode className="w-4 h-4 text-primary" />
              <span>All Table QRs</span>
            </button>
          )}
          <button
            onClick={() => { setEditingTable(null); setShowModal(true); }}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Add Table</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {sortedTables.map((table) => (
          <div key={table._id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${table.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                <TableIcon className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQrTable(table)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary-dark hover:bg-primary hover:text-white rounded-lg text-xs font-bold transition-all"
                  title={`Generate QR Code for Table ${table.number}`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QR</span>
                </button>
                <button onClick={() => handleEdit(table)} className="text-xs font-bold text-primary hover:underline px-1">
                  Edit
                </button>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-lg">Table {table.number}</h4>
              <p className="text-xs text-slate-500 flex items-center mt-1">
                <Layers className="w-3 h-3 mr-1" />
                {table.floorId?.name || 'Unknown Floor'} • {table.seats} Seats
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${table.isActive ? 'text-emerald-500' : 'text-slate-400'}`}>
                {table.isActive ? 'Active' : 'Inactive'}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                ID: {table._id.slice(-4)}
              </span>
            </div>
          </div>
        ))}
        {loading && tables.length === 0 ? (
          <div className="col-span-full py-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : tables.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
            <TableIcon className="w-10 h-10 mb-2 opacity-20" />
            <p>No tables configured yet.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Table Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">{editingTable ? 'Edit Table' : 'Add New Table'}</h3>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-50 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Table Number</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="e.g. 1, 10, VIP-1"
                  value={formData.number}
                  onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Floor</label>
                <select
                  required
                  className="input-field"
                  value={formData.floorId}
                  onChange={(e) => setFormData({ ...formData, floorId: e.target.value })}
                >
                  <option value="">Select Floor</option>
                  {floors.map(f => (
                    <option key={f._id} value={f._id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Seat Count</label>
                <input
                  type="number"
                  required
                  className="input-field"
                  value={formData.seats}
                  onChange={(e) => setFormData({ ...formData, seats: parseInt(e.target.value, 10) || 1 })}
                />
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                />
                <label htmlFor="isActive" className="text-sm font-medium text-slate-700">Active and available for orders</label>
              </div>

              <div className="pt-4 flex space-x-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 rounded-lg font-medium border border-slate-200 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="btn-primary px-8">
                  {editingTable ? 'Save Changes' : 'Create Table'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Table QR Tent Card Modal */}
      {qrTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden qr-print-sheet">
            <div className="bg-secondary-dark text-white px-6 py-5 flex items-center justify-between border-b-4 border-primary">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary-light">Brew Haven • Self-Order</p>
                <h3 className="text-2xl font-black mt-0.5">Table {qrTable.number}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {qrTable.floorId?.name || 'Dining Area'} • {qrTable.seats || 2} Seats
                </p>
              </div>
              <button
                onClick={() => setQrTable(null)}
                className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white qr-print-hide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center">
              <div
                ref={qrCanvasWrapperRef}
                className="p-5 bg-cream/60 border-2 border-cream-dark rounded-3xl shadow-inner mb-4"
              >
                <QRCodeCanvas
                  value={getTableOrderUrl(qrTable)}
                  size={220}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <p className="font-bold text-slate-800 text-base">Scan to View Menu &amp; Order</p>
              <p className="text-xs text-slate-500 mt-1 break-all px-2">{getTableOrderUrl(qrTable)}</p>

              <div className="grid grid-cols-3 gap-2.5 w-full mt-6 qr-print-hide">
                <button
                  onClick={() => handleCopyUrl(qrTable)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-all"
                >
                  {copiedId === qrTable._id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDownloadQrCard(qrTable)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-dark text-xs font-bold transition-all shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>PNG Card</span>
                </button>
                <button
                  onClick={handlePrintQrSheet}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-700 text-xs font-bold transition-all shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable All Tables QR Sheet Modal */}
      {showAllQrs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden qr-print-sheet">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 qr-print-hide">
              <div>
                <h3 className="text-lg font-bold text-slate-800">All Table QR Tent Cards</h3>
                <p className="text-xs text-slate-500">{sortedTables.filter(t => t.isActive !== false).length} active tables ready to print</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintQrSheet}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print All</span>
                </button>
                <button
                  onClick={() => setShowAllQrs(false)}
                  className="p-2 hover:bg-slate-200 rounded-full text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {sortedTables
                .filter(t => t.isActive !== false)
                .map((table) => (
                  <div
                    key={table._id}
                    className="border-2 border-cream-dark rounded-2xl overflow-hidden bg-white flex flex-col items-center text-center break-inside-avoid shadow-sm"
                  >
                    <div className="w-full bg-secondary-dark text-white py-3 px-4 border-b-2 border-primary">
                      <p className="text-[9px] font-black uppercase tracking-[0.25em] text-primary-light">Brew Haven</p>
                      <p className="text-lg font-black">Table {table.number}</p>
                    </div>
                    <div className="p-4 flex flex-col items-center">
                      <QRCodeSVG
                        value={getTableOrderUrl(table)}
                        size={148}
                        level="M"
                        includeMargin={true}
                      />
                      <p className="text-xs font-bold text-slate-700 mt-2">Scan to Order</p>
                      <p className="text-[10px] text-slate-400">{table.floorId?.name || 'Dining'} • {table.seats || 2} Seats</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tables;
