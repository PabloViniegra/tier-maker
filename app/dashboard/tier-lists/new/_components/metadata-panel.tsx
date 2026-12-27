'use client'

import { useRef, useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckIcon,
  CaretDownIcon,
  CaretUpDownIcon,
  GlobeIcon,
  ImageIcon,
  CircleNotchIcon,
  LockIcon,
  XIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible'
import { useTierEditor } from '@/lib/stores/tier-editor'
import { cn } from '@/lib/utils'
import { unwrapAction } from '@/lib/action-result'
import { fadeSwapVariants, hoverRevealVariants } from '@/lib/motion-variants'
import { ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE } from '@/lib/validators/tier-list'
import {
  saveUserCategoryPresetAction,
  deleteUserCategoryPresetAction,
  uploadImagesAction,
} from '../actions'
import type { UserCategoryPreset } from '@/lib/queries/user-category-presets'

const ACCEPT = ALLOWED_IMAGE_TYPES.join(',')

const VISIBILITY_OPTIONS = [
  { value: true, label: 'Public', Icon: GlobeIcon },
  { value: false, label: 'Private', Icon: LockIcon },
] as const

export function MetadataPanel({
  categoryPresets,
  userPresets: initialUserPresets,
}: {
  categoryPresets: string[]
  userPresets: UserCategoryPreset[]
}) {
  const metadata = useTierEditor((s) => s.metadata)
  const setMetadata = useTierEditor((s) => s.setMetadata)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categoryInput, setCategoryInput] = useState(metadata.category)
  const [userPresets, setUserPresets] = useState(initialUserPresets)
  const [isPending, startTransition] = useTransition()
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const filteredDefaults = categoryPresets.filter((p) =>
    p.toLowerCase().includes(categoryInput.toLowerCase().trim())
  )
  const filteredUser = userPresets.filter((p) =>
    p.name.toLowerCase().includes(categoryInput.toLowerCase().trim())
  )
  const inputTrimmed = categoryInput.trim()
  const isAlreadyPreset =
    categoryPresets.some(
      (p) => p.toLowerCase() === inputTrimmed.toLowerCase()
    ) ||
    userPresets.some((p) => p.name.toLowerCase() === inputTrimmed.toLowerCase())

  function selectCategory(value: string) {
    setMetadata({ category: value })
    setCategoryInput(value)
    setCategoryOpen(false)
  }

  function handleSaveAndUse() {
    if (!inputTrimmed) return
    startTransition(async () => {
      try {
        const saved = await saveUserCategoryPresetAction(inputTrimmed)
        if (saved) {
          setUserPresets((prev) => [saved, ...prev])
          toast.success(`"${inputTrimmed}" saved as preset`)
        }
        selectCategory(inputTrimmed)
      } catch {
        toast.error('Could not save preset. Try again.')
      }
    })
  }

  function handleDeletePreset(preset: UserCategoryPreset) {
    setUserPresets((prev) => prev.filter((p) => p.id !== preset.id))
    startTransition(async () => {
      try {
        await deleteUserCategoryPresetAction(preset.id)
      } catch {
        setUserPresets((prev) => [preset, ...prev])
        toast.error('Could not delete preset. Try again.')
      }
    })
  }

  async function handleCoverFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    if (!file.type.startsWith('image/')) {
      toast.error('Cover must be an image')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Cover image must be 4 MB or smaller')
      return
    }
    setIsUploadingCover(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { url } = await unwrapAction(
        uploadImagesAction(fd),
        'Upload failed. Try again.'
      )
      setMetadata({ coverImageUrl: url })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed'
      toast.error(message)
    } finally {
      setIsUploadingCover(false)
    }
  }

  return (
    <section
      aria-labelledby="metadata-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5"
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2 id="metadata-heading" className="font-heading text-sm">
          Details
        </h2>
      </header>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <Label
            htmlFor="title"
            className="text-xs font-medium text-muted-foreground"
          >
            Title
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {metadata.title.length}/80
          </span>
        </div>
        <Input
          id="title"
          value={metadata.title}
          onChange={(e) => setMetadata({ title: e.target.value })}
          name="title"
          autoComplete="off"
          placeholder="Best movies of all time…"
          maxLength={80}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="category"
            className="text-xs font-medium text-muted-foreground"
          >
            Category
          </Label>
          <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
            <PopoverTrigger
              render={
                <Button
                  id="category"
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={categoryOpen}
                  className="w-full justify-between font-normal"
                />
              }
            >
              <span
                className={cn(
                  'truncate',
                  !metadata.category && 'text-muted-foreground'
                )}
              >
                {metadata.category || 'Pick a category'}
              </span>
              <CaretUpDownIcon
                weight="bold"
                size={14}
                className="opacity-50"
                aria-hidden="true"
              />
            </PopoverTrigger>
            <PopoverContent
              className="w-[var(--anchor-width)] p-0"
              align="start"
            >
              <Command
                filter={(value, search) => {
                  if (value.toLowerCase().includes(search.toLowerCase()))
                    return 1
                  return 0
                }}
              >
                <CommandInput
                  value={categoryInput}
                  onValueChange={setCategoryInput}
                  aria-label="Search or type a category"
                  placeholder="Search or type a category…"
                />
                <CommandList>
                  <CommandEmpty>
                    <div className="flex flex-col gap-1 p-1">
                      <button
                        type="button"
                        onClick={() => selectCategory(inputTrimmed)}
                        className="rounded px-2 py-1.5 text-left text-sm text-primary-text hover:bg-accent hover:text-accent-foreground"
                      >
                        Use “{inputTrimmed}”
                      </button>
                      {inputTrimmed && !isAlreadyPreset && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={handleSaveAndUse}
                          className="rounded px-2 py-1.5 text-left text-sm font-medium text-primary-text hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                        >
                          Save and use “{inputTrimmed}”
                        </button>
                      )}
                    </div>
                  </CommandEmpty>

                  {filteredDefaults.length > 0 && (
                    <CommandGroup heading="Presets">
                      {filteredDefaults.map((preset) => (
                        <CommandItem
                          key={preset}
                          value={preset}
                          onSelect={selectCategory}
                        >
                          {preset}
                          <CheckIcon
                            weight="bold"
                            className={cn(
                              'ml-auto opacity-0',
                              metadata.category === preset && 'opacity-100'
                            )}
                            aria-hidden="true"
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {filteredUser.length > 0 && (
                    <>
                      {filteredDefaults.length > 0 && <CommandSeparator />}
                      <CommandGroup heading="My categories">
                        {filteredUser.map((preset) => (
                          <CommandItem
                            key={preset.id}
                            value={preset.name}
                            onSelect={selectCategory}
                            className="group"
                          >
                            <span className="flex-1">{preset.name}</span>
                            <CheckIcon
                              weight="bold"
                              className={cn(
                                'shrink-0 opacity-0',
                                metadata.category === preset.name &&
                                  'opacity-100'
                              )}
                              aria-hidden="true"
                            />
                            <button
                              type="button"
                              aria-label={`Delete preset ${preset.name}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeletePreset(preset)
                              }}
                              className="ml-1 shrink-0 rounded opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                            >
                              <XIcon
                                weight="bold"
                                size={12}
                                aria-hidden="true"
                              />
                            </button>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-col gap-2">
          <Label
            htmlFor="cover-image-input"
            className="text-xs font-medium text-muted-foreground"
          >
            Cover
          </Label>
          <input
            ref={coverInputRef}
            id="cover-image-input"
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={handleCoverFileChange}
            data-testid="cover-file-input"
          />
          <AnimatePresence initial={false}>
            {metadata.coverImageUrl ? (
              <motion.div
                key="cover-preview"
                variants={fadeSwapVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="group/cover relative aspect-video w-full overflow-hidden rounded-md border border-border"
              >
                <motion.div
                  className="relative h-full w-full"
                  initial="rest"
                  whileHover="hover"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={metadata.coverImageUrl}
                    alt="Cover image preview"
                    width={640}
                    height={360}
                    className="h-full w-full object-cover"
                  />
                  <motion.button
                    type="button"
                    variants={hoverRevealVariants}
                    whileFocus="hover"
                    onClick={() => setMetadata({ coverImageUrl: undefined })}
                    className="absolute top-1 right-1 rounded bg-background/80 p-0.5 text-muted-foreground hover:text-foreground"
                    aria-label="Remove cover"
                  >
                    <XIcon weight="bold" size={14} aria-hidden="true" />
                  </motion.button>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="cover-button"
                variants={fadeSwapVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-full justify-start gap-2 px-2.5"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={isUploadingCover}
                >
                  {isUploadingCover ? (
                    <CircleNotchIcon
                      weight="bold"
                      size={14}
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <ImageIcon size={14} aria-hidden="true" />
                  )}
                  {isUploadingCover ? 'Uploading…' : 'Upload cover'}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-xs font-medium text-muted-foreground">
            Visibility
          </legend>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-border p-1">
            {VISIBILITY_OPTIONS.map(({ value, label, Icon }) => (
              <label
                key={label}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="visibility"
                  className="sr-only"
                  checked={metadata.isPublic === value}
                  onChange={() => setMetadata({ isPublic: value })}
                />
                <Icon size={13} aria-hidden="true" />
                {label}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {metadata.isPublic
              ? 'Anyone can find it on Explore.'
              : 'Only you can see it.'}
          </p>
        </fieldset>
      </div>

      <Collapsible>
        <CollapsibleTrigger
          render={
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            />
          }
        >
          <CaretDownIcon
            weight="bold"
            size={12}
            className="[[data-open]_&]:rotate-180"
            aria-hidden="true"
          />
          More details
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-2 pt-3">
            <div className="flex items-baseline justify-between">
              <Label
                htmlFor="description"
                className="text-xs font-medium text-muted-foreground"
              >
                Description
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {metadata.description.length}/500
              </span>
            </div>
            <Textarea
              id="description"
              value={metadata.description}
              onChange={(e) => setMetadata({ description: e.target.value })}
              name="description"
              autoComplete="off"
              placeholder="A short description of your tier list…"
              maxLength={500}
              className="min-h-8 resize-none"
              rows={1}
            />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}
