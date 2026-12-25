import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm, useAuth } from '../context/AppContext';
import { apiPost, apiDel, fetchFileUrl, downloadFile } from '../api/client';
import { PageHeader, Card, Table, SearchInput, Select, Button, AddButton, ErrorBox, Modal, Field, Input, FileButton, Spinner, Badge } from '../components/ui';
import { DOCUMENT_TYPES } from '../lib/constants';
import { fmtDate, npr } from '../lib/format';
import { IconFile, IconUpload, IconTrash, IconDownload, IconEye, IconClose } from '../components/icons';

export default function Documents() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ type: 'receipt', tour: '', income: '', expense: '' });
  const [preview, setPreview] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const toast = useToast();
  const confirm = useConfirm();
  const { has } = useAuth();

  const { data: tours } = useFetch('/tours?sort=-departureDate');
  const { data, loading, error, refetch } = useFetch(`/documents?search=${encodeURIComponent(search)}&type=${type}`, [search, type]);
  const rows = data || [];

  const doUpload = async (file) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', form.type);
      if (form.tour) fd.append('tour', form.tour);
      if (form.income) fd.append('income', form.income);
      if (form.expense) fd.append('expense', form.expense);
      await apiPost('/documents/upload', fd);
      toast.success('Document uploaded and linked');
      setUploadOpen(false);
      refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const openPreview = async (doc) => {
    setPreview(doc);
    setPreviewUrl('');
    const url = await fetchFileUrl(doc._id);
    setPreviewUrl(url);
  };

  const askDelete = async (doc) => {
    const ok = await confirm({
      title: `Delete "${doc.originalName}"?`,
      message: 'The file will be permanently removed from storage.',
      confirmText: 'Delete file',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/documents/${doc._id}`);
      toast.success('Document deleted');
      setPreview(null);
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const download = async (doc) => {
    try {
      await downloadFile(`/documents/${doc._id}/file`, doc.originalName);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const isImage = (n) => /\.(png|jpe?g|gif|webp)$/i.test(n);
  const isPdf = (n) => /\.pdf$/i.test(n);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Receipts & Documents"
        subtitle="Store bills, receipts and invoices — linked to their income, expense or tour"
        actions={<AddButton onClick={() => setUploadOpen(true)}>Upload Document</AddButton>}
      />

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search file name…" className="w-full sm:w-72" />
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-64">
            <option value="">All document types</option>
            {DOCUMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} file(s)</span>
        </div>
        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            {
              label: 'Document',
              render: (r) => (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <IconFile size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{r.originalName}</p>
                    <p className="text-xs text-slate-400">{(r.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              ),
            },
            { label: 'Type', render: (r) => <Badge>{DOCUMENT_TYPES.find((t) => t.value === r.type)?.label || r.type}</Badge> },
            { label: 'Linked Tour', render: (r) => <span className="text-slate-600">{r.tour?.name || '—'}</span> },
            {
              label: 'Linked Record',
              render: (r) =>
                r.income ? (
                  <span className="text-emerald-600">Income: {r.income.title} ({npr(r.income.amount)})</span>
                ) : r.expense ? (
                  <span className="text-rose-600">Expense: {r.expense.title} ({npr(r.expense.amount)})</span>
                ) : r.booking ? (
                  <span className="text-indigo-600">Booking {r.booking.bookingId}</span>
                ) : (
                  <span className="text-slate-300">—</span>
                ),
            },
            { label: 'Uploaded', render: (r) => fmtDate(r.createdAt) },
            { label: 'By', render: (r) => r.uploadedBy?.name || '—' },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700" title="Preview" onClick={() => openPreview(r)}>
                    <IconEye size={15} />
                  </button>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Download" onClick={() => download(r)}>
                    <IconDownload size={15} />
                  </button>
                  {has('settings') && (
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete" onClick={() => askDelete(r)}>
                      <IconTrash size={15} />
                    </button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          keyOf={(r) => r._id}
          loading={loading}
          empty="No documents uploaded yet."
          onRowClick={openPreview}
        />
      </Card>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload document"
        subtitle="Receipts, hotel bills, fuel bills, invoices and more"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button loading={uploading} onClick={() => document.getElementById('doc-file-input')?.click()}>
              <IconUpload size={15} /> Choose file
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Document type">
              <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                {DOCUMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </Field>
            <Field label="Link to tour (optional)">
              <Select value={form.tour} onChange={(e) => setForm((f) => ({ ...f, tour: e.target.value }))}>
                <option value="">— No tour —</option>
                {(tours || []).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </Select>
            </Field>
          </div>
          <FileButton onFile={doUpload} className="w-full !justify-center !py-4 border-dashed">
            {uploading ? 'Uploading…' : 'Click to select a file (image, PDF, Word or Excel · max 10MB)'}
          </FileButton>
          <input
            id="doc-file-input"
            type="file"
            className="hidden"
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) doUpload(f);
              e.target.value = '';
            }}
          />
          <p className="text-xs text-slate-400">
            Files are stored securely on the server and can be attached automatically when recording income or expenses.
          </p>
        </div>
      </Modal>

      <Modal open={!!preview} onClose={() => { setPreview(null); setPreviewUrl(''); }} size="lg" title={preview?.originalName} subtitle={preview ? fmtDate(preview.createdAt) : ''}>
        <div className="space-y-4">
          {!previewUrl && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Spinner className="text-brand-600" /> Loading document…
            </div>
          )}
          {previewUrl && isImage(preview.originalName) && <img src={previewUrl} alt={preview.originalName} className="mx-auto max-h-[60vh] rounded-xl" />}
          {previewUrl && isPdf(preview.originalName) && <iframe src={previewUrl} title="preview" className="h-[60vh] w-full rounded-xl border border-slate-200" />}
          {previewUrl && !isImage(preview.originalName) && !isPdf(preview.originalName) && (
            <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
              Preview not available for this file type.
              <div className="mt-4">
                <Button onClick={() => download(preview)}>Download file</Button>
              </div>
            </div>
          )}
          <div className="flex justify-between gap-2 border-t border-slate-200 pt-4">
            <Button variant="ghost" className="!text-rose-600" onClick={() => askDelete(preview)}>
              <IconTrash size={15} /> Delete
            </Button>
            <Button onClick={() => download(preview)}>
              <IconDownload size={15} /> Download
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
