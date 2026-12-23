import type { LegalSection } from '@/lib/legal/content'

type LegalSectionsProps = {
  sections: LegalSection[]
}

export function LegalSections({ sections }: LegalSectionsProps) {
  return (
    <div className="space-y-6 text-sm leading-relaxed text-foreground/90">
      {sections.map((section) => (
        <section key={section.title}>
          <h2 className="mb-1 font-heading text-base text-foreground">
            {section.title}
          </h2>
          <p>{section.content}</p>
        </section>
      ))}
    </div>
  )
}
