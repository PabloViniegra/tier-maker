'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { toast } from 'sonner'
import { DragDropContext, type OnDragEndResponder } from '@hello-pangea/dnd'
import { PlusIcon } from '@phosphor-icons/react'
import {
  useTierEditor,
  initialState,
  buildSavePayload,
  editorSnapshotFromSeed,
  failedUploads,
  hasPendingUploads,
  serializeEditorState,
  type TierListDetailSeed,
} from '@/lib/stores/tier-editor'
import { useTierDnd } from '@/lib/hooks/use-tier-dnd'
import { TIER_ROW_DRAG_TYPE } from '@/lib/hooks/tier-dnd-constants'
import { MAX_FILE_SIZE, MAX_ITEM_COUNT } from '@/lib/validators/tier-list'
import { compressImage } from '@/lib/image-compress'
import { unwrapAction } from '@/lib/action-result'
import { MetadataPanel } from './metadata-panel'
import { ItemBank } from './item-bank'
import { TierBoard } from './tier-board'
import { SaveBar } from './save-bar'
import type { LabeledFile } from './image-label-modal'
import { uploadImagesAction, createTierListAction } from '../actions'
import { updateTierListStructureAction } from '../../[id]/edit/actions'
import { PageHeader } from '@/components/page-header'
import type { UserCategoryPreset } from '@/lib/queries/user-category-presets'
import { useUnsavedChangesGuard } from '@/lib/hooks/use-unsaved-changes-guard'
import { isEditableTarget } from '@/lib/utils/is-editable-target'

// Only needed once files are picked, pasted or dropped.
const ImageLabelModal = dynamic(
  () => import('./image-label-modal').then((m) => m.ImageLabelModal),
  { ssr: false }
)

type QueuedUpload = { id: string; file: File }

type TierListCreatorProps = {
  categoryPresets: string[]
  userCategoryPresets: UserCategoryPreset[]
} & (
  | { initialData: TierListDetailSeed; editId: string }
  | { initialData?: never; editId?: never }
)

export function TierListCreator({
  categoryPresets,
  userCategoryPresets,
  initialData,
  editId,
}: TierListCreatorProps) {
  const isEditMode = editId !== undefined
  const committedUrls = new Set<string>()
  if (isEditMode && initialData) {
    if (initialData.coverImageUrl) committedUrls.add(initialData.coverImageUrl)
    for (const item of initialData.sidebarItems) {
      if (item.url) committedUrls.add(item.url)
    }
    for (const row of initialData.rows) {
      for (const item of row.items) {
        if (item.url) committedUrls.add(item.url)
      }
    }
  }
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const { onDragEnd } = useTierDnd()
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null)
  const [savedSnapshot] = useState(() =>
    serializeEditorState(
      initialData ? editorSnapshotFromSeed(initialData) : initialState
    )
  )
  // Subscribe to the derived flag so edits don't re-render the whole editor.
  const isDirty = useTierEditor(
    (s) => serializeEditorState(s) !== savedSnapshot
  )
  const confirmNavigation = useUnsavedChangesGuard(isDirty)

  useEffect(() => {
    if (initialData) {
      useTierEditor.getState().initFromDb(initialData)
    } else {
      useTierEditor.getState().reset()
    }
    return () => {
      useTierEditor.getState().reset()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const openModal = useCallback(
    (files: File[]) => {
      const { bankItems, rows } = useTierEditor.getState()
      const filtered: File[] = []
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image`)
          continue
        }
        if (file.type === 'image/gif' && file.size > MAX_FILE_SIZE) {
          toast.error(`${file.name} is larger than 4 MB`)
          continue
        }
        filtered.push(file)
      }
      const totalItems =
        bankItems.length + rows.reduce((n, r) => n + r.items.length, 0)
      if (totalItems + filtered.length > MAX_ITEM_COUNT) {
        toast.error(
          `You can upload at most ${MAX_ITEM_COUNT} images per tier list`
        )
        return
      }
      if (filtered.length > 0) setPendingFiles(filtered)
    },
    [setPendingFiles]
  )

  const openModalRef = useRef(openModal)
  useEffect(() => {
    openModalRef.current = openModal
  }, [openModal])

  const failedFilesRef = useRef(new Map<string, File>())

  const uploadQueued = useCallback(async (queued: QueuedUpload[]) => {
    const { markItemUploaded, markItemError } = useTierEditor.getState()
    const uploads: Promise<void>[] = []
    // Decoding happens at full resolution, so compress one image at a time to
    // keep memory bounded on phones; uploads still run in parallel.
    for (const { file, id } of queued) {
      const upload = async (compressed: File) => {
        if (compressed.size > MAX_FILE_SIZE) {
          throw new Error(`${file.name} is larger than 4 MB`)
        }
        const fd = new FormData()
        fd.append('file', compressed)
        const { url } = await unwrapAction(
          uploadImagesAction(fd),
          'Upload failed. Try again.'
        )
        markItemUploaded(id, url)
      }
      const compressed = await compressImage(file).catch(() => file)
      uploads.push(
        upload(compressed).catch((err) => {
          failedFilesRef.current.set(id, file)
          markItemError(id)
          toast.error(err instanceof Error ? err.message : 'Upload failed')
        })
      )
    }
    await Promise.all(uploads)
  }, [])

  const handleModalConfirm = useCallback(
    (labeled: LabeledFile[]) => {
      setPendingFiles(null)
      const { addUploadingItem } = useTierEditor.getState()
      void uploadQueued(
        labeled.map(({ file, label }) => ({
          file,
          id: addUploadingItem(label),
        }))
      )
    },
    [uploadQueued]
  )

  const handleRetryFailed = useCallback(() => {
    const state = useTierEditor.getState()
    const queued = failedUploads(state).flatMap(({ id }) => {
      const file = failedFilesRef.current.get(id)
      return file ? [{ id, file }] : []
    })
    failedFilesRef.current.clear()
    for (const { id } of queued) state.markItemUploading(id)
    void uploadQueued(queued)
  }, [uploadQueued])

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      if (isEditableTarget(e.target)) return
      const items = Array.from(e.clipboardData?.items ?? [])
      const files: File[] = []
      for (const item of items) {
        if (item.kind === 'file') {
          const f = item.getAsFile()
          if (f) files.push(f)
        }
      }
      if (files.length === 0) return
      openModalRef.current(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  useEffect(() => {
    function onDragOver(e: DragEvent) {
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault()
        setIsDraggingFile(true)
      }
    }
    function onDragLeave(e: DragEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.id === 'page-dropzone-overlay'
      ) {
        setIsDraggingFile(false)
      }
    }
    function onDrop(e: DragEvent) {
      if (!e.dataTransfer?.files?.length) return
      e.preventDefault()
      setIsDraggingFile(false)
      openModalRef.current(Array.from(e.dataTransfer.files))
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  const handleSave = useCallback(() => {
    const current = useTierEditor.getState()
    if (current.metadata.title.trim() === '') {
      toast.error('Title is required')
      return
    }
    if (current.metadata.category.trim() === '') {
      toast.error('Category is required')
      return
    }
    if (hasPendingUploads(current)) {
      toast.error('Wait for uploads to finish')
      return
    }
    if (failedUploads(current).length > 0) {
      toast.error('Retry or remove the failed images before saving')
      return
    }
    if (
      !isEditMode &&
      current.bankItems.length === 0 &&
      current.rows.every((r) => r.items.length === 0)
    ) {
      toast.error('Upload at least one image')
      return
    }
    startTransition(async () => {
      try {
        const payload = buildSavePayload(current)
        if (isEditMode && editId) {
          await unwrapAction(
            updateTierListStructureAction(editId, payload),
            'Could not save tier list. Try again.'
          )
          useTierEditor.getState().reset()
          toast.success('Tier list updated')
          router.push('/dashboard/tier-lists')
        } else {
          await unwrapAction(
            createTierListAction(payload),
            'Could not save tier list. Try again.'
          )
          useTierEditor.getState().reset()
          toast.success('Tier list created')
          router.push('/dashboard')
        }
        router.refresh()
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not save tier list'
        toast.error(message)
      }
    })
  }, [router, isEditMode, editId])

  const handleDragEnd: OnDragEndResponder = (result, provided) => {
    if (result.type === TIER_ROW_DRAG_TYPE) {
      if (result.destination) {
        useTierEditor
          .getState()
          .moveRow(result.draggableId, result.destination.index)
      }
      return
    }
    onDragEnd(result, provided)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        backHref={isEditMode ? '/dashboard/tier-lists' : '/dashboard'}
        title={isEditMode ? 'Edit tier list' : 'New tier list'}
        onBack={confirmNavigation}
      >
        <SaveBar onSave={handleSave} isSaving={isPending} />
      </PageHeader>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[320px_minmax(0,1fr)_260px] lg:items-start">
          <ItemBank
            onPickFiles={openModal}
            onRetryFailed={handleRetryFailed}
            committedUrls={committedUrls}
          />
          <TierBoard canReorderRows={isEditMode} />
          <MetadataPanel
            categoryPresets={categoryPresets}
            userPresets={userCategoryPresets}
          />
        </div>
      </DragDropContext>

      {isDraggingFile && <PageDropOverlay />}

      {pendingFiles && (
        <ImageLabelModal
          files={pendingFiles}
          onConfirm={handleModalConfirm}
          onCancel={() => setPendingFiles(null)}
        />
      )}
    </div>
  )
}

function PageDropOverlay() {
  return (
    <div
      id="page-dropzone-overlay"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-primary bg-surface px-10 py-8 shadow-overlay">
        <PlusIcon
          weight="bold"
          size={28}
          className="text-primary-text"
          aria-hidden="true"
        />
        <p className="font-heading text-base">Drop images to upload</p>
        <p className="text-xs text-muted-foreground">
          JPG, PNG, WEBP, GIF · GIFs up to 4 MB
        </p>
      </div>
    </div>
  )
}
