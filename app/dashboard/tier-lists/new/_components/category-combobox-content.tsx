'use client'

import { CheckIcon, XIcon } from '@phosphor-icons/react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { cn } from '@/lib/utils'
import type { UserCategoryPreset } from '@/lib/queries/user-category-presets'

type CategoryComboboxContentProps = {
  categoryInput: string
  onCategoryInputChange: (value: string) => void
  selectedCategory: string
  inputTrimmed: string
  isAlreadyPreset: boolean
  isPending: boolean
  filteredDefaults: string[]
  filteredUser: UserCategoryPreset[]
  onSelectCategory: (value: string) => void
  onSaveAndUse: () => void
  onDeletePreset: (preset: UserCategoryPreset) => void
}

export function CategoryComboboxContent({
  categoryInput,
  onCategoryInputChange,
  selectedCategory,
  inputTrimmed,
  isAlreadyPreset,
  isPending,
  filteredDefaults,
  filteredUser,
  onSelectCategory,
  onSaveAndUse,
  onDeletePreset,
}: CategoryComboboxContentProps) {
  return (
    <Command
      filter={(value, search) => {
        if (value.toLowerCase().includes(search.toLowerCase())) return 1
        return 0
      }}
    >
      <CommandInput
        autoFocus
        value={categoryInput}
        onValueChange={onCategoryInputChange}
        aria-label="Search or type a category"
        placeholder="Search or type a category…"
      />
      <CommandList>
        <CommandEmpty>
          <div className="flex flex-col gap-1 p-1">
            <button
              type="button"
              onClick={() => onSelectCategory(inputTrimmed)}
              className="rounded px-2 py-1.5 text-left text-sm text-primary-text hover:bg-accent hover:text-accent-foreground"
            >
              Use “{inputTrimmed}”
            </button>
            {inputTrimmed && !isAlreadyPreset && (
              <button
                type="button"
                disabled={isPending}
                onClick={onSaveAndUse}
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
                onSelect={onSelectCategory}
              >
                {preset}
                <CheckIcon
                  weight="bold"
                  className={cn(
                    'ml-auto opacity-0',
                    selectedCategory === preset && 'opacity-100'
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
                  onSelect={onSelectCategory}
                  className="group"
                >
                  <span className="flex-1">{preset.name}</span>
                  <CheckIcon
                    weight="bold"
                    className={cn(
                      'shrink-0 opacity-0',
                      selectedCategory === preset.name && 'opacity-100'
                    )}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    aria-label={`Delete preset ${preset.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeletePreset(preset)
                    }}
                    className="ml-1 shrink-0 rounded opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                  >
                    <XIcon weight="bold" size={12} aria-hidden="true" />
                  </button>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </Command>
  )
}
