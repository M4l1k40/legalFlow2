
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import AsyncState from '../../components/common/AsyncState';
import FormField, { inputClass } from '../../components/common/FormField';
import { primaryButton, secondaryButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import useAction from '../../hooks/useAction';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { downloadDocumentFile } from '../../utils/downloadFile';
import {
  ACCEPT_ATTRIBUTE,
  describeDocumentError,
  formatFileSize,
  validateUploadFile
} from '../../utils/documents';
import { getRuntimeLocale } from '../../i18n/runtime.js';

function formatDate(value) {
  const date = value ? new Date(value) : null;

  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(getRuntimeLocale(), {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : '—';
}

export default function ClientDocumentsPage() {
  const { loading: authLoading, isAuthenticated } = useAuth();
  const casesState = useApi('/api/cases');

  const cases = useMemo(
    () => Array.isArray(casesState.data) ? casesState.data : [],
    [casesState.data]
  );

  const [pickedCaseId, setCaseId] = useState('');
  const caseId = pickedCaseId || cases[0]?.id || '';

  const [docs, setDocs] = useState({
    loading: true,
    error: null,
    groups: []
  });

  const [reload, setReload] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [description, setDescription] = useState('');
  const [fieldError, setFieldError] = useState(null);

  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState(null);

  const {
    busyKey,
    feedback,
    run,
    clearFeedback
  } = useAction();

  useEffect(() => {
    if (authLoading || !isAuthenticated || casesState.loading) {
      return undefined;
    }

    if (casesState.error) {
      setDocs({
        loading: false,
        error: casesState.error,
        groups: []
      });
      return undefined;
    }

    let active = true;

    Promise.all(
      cases.map((item) =>
        api.get(`/api/documents/case/${item.id}`)
          .then((list) => ({
            case: item,
            documents: Array.isArray(list) ? list : []
          }))
      )
    )
      .then((groups) => {
        if (active) {
          setDocs({
            loading: false,
            error: null,
            groups
          });
        }
      })
      .catch((error) => {
        if (active) {
          setDocs({
            loading: false,
            error,
            groups: []
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    authLoading,
    isAuthenticated,
    casesState.loading,
    casesState.error,
    cases,
    reload
  ]);

  const visible = docs.groups.filter(
    (group) => group.documents.length > 0
  );

  function resetForm() {
    setShowForm(false);
    setFile(null);
    setFileInputKey((key) => key + 1);
    setDescription('');
    setFieldError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!caseId) {
      setFieldError('Aucun dossier disponible.');
      return;
    }

    const problem = validateUploadFile(file);

    if (problem) {
      setFieldError(problem);
      return;
    }

    setFieldError(null);

    const data = new FormData();
    data.append('file', file);
    data.append('caseId', caseId);
    data.append('visibility', 'CASE_MEMBERS');

    if (description.trim()) {
      data.append('description', description.trim());
    }

    const ok = await run(
      'create',
      () => api.post('/api/documents/upload', data),
      'Document envoyé avec succès.',
      describeDocumentError
    );

    if (ok) {
      resetForm();
      setReload((key) => key + 1);
    }
  }

  async function download(doc) {
    setDownloadError(null);
    setDownloading(doc.id);

    try {
      await downloadDocumentFile(doc.id, doc.fileName);
    } catch (error) {
      setDownloadError(
        describeDocumentError(error, { download: true })
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mes documents"
        title="Documents de vos dossiers"
        description="Consultez les documents partagés par votre cabinet ou envoyez vos propres documents."
        action={
          caseId && !showForm ? (
            <button
              type="button"
              className={primaryButton}
              onClick={() => {
                clearFeedback();
                setShowForm(true);
              }}
            >
              Envoyer un document
            </button>
          ) : null
        }
      />

      {feedback ? (
        <div
          className={`rounded-xl border p-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {downloadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {downloadError}
        </div>
      ) : null}

      <AsyncState
        loading={authLoading || casesState.loading}
        error={casesState.error}
        onRetry={casesState.refetch}
        isEmpty={cases.length === 0}
        emptyMessage="Aucun dossier disponible pour le moment."
        loadingMessage="Chargement de vos dossiers…"
      >
        <div className="space-y-6">
          <SectionCard title="Dossier">
            <FormField
              label="Dossier concerné"
              htmlFor="documentCase"
            >
              <select
                id="documentCase"
                className={inputClass}
                value={caseId}
                onChange={(event) => {
                  setCaseId(event.target.value);
                  resetForm();
                  clearFeedback();
                }}
              >
                {cases.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.reference} · {item.title}
                  </option>
                ))}
              </select>
            </FormField>
          </SectionCard>

          {showForm ? (
            <SectionCard title="Envoyer un document">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-4"
              >
                <FormField
                  label="Fichier"
                  htmlFor="documentFile"
                  required
                  error={fieldError}
                  hint="PDF, Word, Excel, PowerPoint, texte ou image · 10 Mo maximum"
                >
                  <input
                    key={fileInputKey}
                    id="documentFile"
                    type="file"
                    accept={ACCEPT_ATTRIBUTE}
                    className={inputClass}
                    onChange={(event) => {
                      setFile(event.target.files?.[0] || null);
                      setFieldError(null);
                    }}
                    disabled={busyKey === 'create'}
                  />
                </FormField>

                <FormField
                  label="Description"
                  htmlFor="documentDescription"
                >
                  <input
                    id="documentDescription"
                    className={inputClass}
                    maxLength={500}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    disabled={busyKey === 'create'}
                  />
                </FormField>

                <p className="text-sm text-slate-500">
                  Votre document sera partagé avec les membres autorisés de ce dossier.
                </p>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className={primaryButton}
                    disabled={busyKey === 'create'}
                  >
                    {busyKey === 'create'
                      ? 'Envoi en cours…'
                      : 'Envoyer'}
                  </button>

                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={resetForm}
                    disabled={busyKey === 'create'}
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </SectionCard>
          ) : null}

          <SectionCard title="Documents de vos dossiers">
            <AsyncState
              loading={docs.loading}
              error={docs.error}
              onRetry={() => setReload((key) => key + 1)}
              isEmpty={visible.length === 0}
              emptyMessage="Aucun document partagé pour le moment."
              loadingMessage="Chargement de vos documents…"
            >
              <div className="space-y-6">
                {visible.map(({ case: item, documents }) => (
                  <div key={item.id}>
                    <h3 className="mb-3 font-semibold text-slate-800">
                      {item.title} · {item.reference}
                    </h3>

                    <div className="space-y-3">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="break-all font-medium text-slate-800">
                              {doc.fileName}
                            </div>

                            <div className="text-sm text-slate-500">
                              Ajouté le {formatDate(doc.createdAt)}
                              {doc.fileType ? ` · ${doc.fileType}` : ''}
                              {formatFileSize(doc.fileSize) !== '—'
                                ? ` · ${formatFileSize(doc.fileSize)}`
                                : ''}
                            </div>

                            {doc.description ? (
                              <div className="mt-1 text-sm text-slate-600">
                                {doc.description}
                              </div>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            className={secondaryButton}
                            disabled={downloading === doc.id}
                            onClick={() => download(doc)}
                          >
                            {downloading === doc.id
                              ? 'Téléchargement…'
                              : 'Télécharger'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </AsyncState>
          </SectionCard>
        </div>
      </AsyncState>
    </div>
  );
}
