/** Chores to pick from, each with its icon. */
export const IDEAS = [
  { icon: 'bed', title: 'Make the bed' },
  { icon: 'broom', title: 'Tidy your room' },
  { icon: 'silverware-clean', title: 'Wash the dishes' },
  { icon: 'paw', title: 'Feed the pet' },
  { icon: 'trash-can', title: 'Take out the rubbish' },
  { icon: 'pencil', title: 'Homework' },
  { icon: 'silverware-fork-knife', title: 'Set the table' },
  { icon: 'washing-machine', title: 'Do the laundry' },
  { icon: 'watering-can', title: 'Water the plants' },
  { icon: 'book-open-page-variant', title: 'Read a book' },
  { icon: 'chef-hat', title: 'Help cook' },
  { icon: 'car-wash', title: 'Wash the car' },
] as const

const WORDS: [RegExp, string][] = [
  [/\b(bed|pillow|blanket)/, 'bed'],
  [/\b(dish|plate|dishwasher)/, 'silverware-clean'],
  [/\b(table|cutlery)/, 'silverware-fork-knife'],
  [/\b(pet|cat|dog|fish|hamster|rabbit|bird|walk)/, 'paw'],
  [/\b(rubbish|trash|garbage|bin|bins|recycl)/, 'trash-can'],
  [/\b(laundry|clothes|iron|fold)/, 'washing-machine'],
  [/\b(plant|water|garden|flower|lawn|grass)/, 'watering-can'],
  [/\b(read|book|reading)/, 'book-open-page-variant'],
  [/\b(homework|study|maths?|write|school|practi[cs]e)/, 'pencil'],
  [/\b(cook|bake|lunch|dinner|breakfast|kitchen)/, 'chef-hat'],
  [/\b(car|bike)/, 'car-wash'],
  [/\b(shop|shopping|groceries)/, 'cart'],
  [/\b(teeth|tooth|brush)/, 'tooth'],
  [/\b(shower|bath)/, 'shower'],
  [/\b(piano|guitar|music|violin)/, 'music'],
  [/\b(baby|brother|sister)/, 'baby-face-outline'],
  [/\b(clean|tidy|sweep|vacuum|hoover|mop|dust|room|floor)/, 'broom'],
]

/** The icon for a chore, from what it is called, so a parent never has to choose one. */
export function choreIcon(title: string): string {
  const text = title.trim().toLowerCase()
  const idea = IDEAS.find((item) => item.title.toLowerCase() === text)
  return idea?.icon ?? WORDS.find(([words]) => words.test(text))?.[1] ?? 'star-four-points'
}
