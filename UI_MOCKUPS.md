# Dear Frank Command Center — UI Mockups & Interactions

## Feature 1: Photo Manager Page (`/photos`)

### Layout Overview
```
┌─────────────────────────────────────────────────────────────┐
│ Frank photo library                         [Add photos ▼]  │
├─────────────────────────────────────────────────────────────┤
│ [All photos] [Available] [Used recently] [Never used]        │
├─────────────────────────────────────────────────────────────┤
│
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  │              │  │              │  │              │
│  │   [Image]    │  │   [Image]    │  │   [Image]    │
│  │              │  │              │  │              │
│  │ [tags]       │  │ [tags]       │  │ [tags]       │
│  │ Used 5x •5d  │  │ Used 0x •nev │  │ Used 12x •2d │
│  │ [Edit][Avail]│  │ [Edit][Avail]│  │ [Edit][Avail]│
│  │           [×]│  │           [×]│  │           [×]│
│  └──────────────┘  └──────────────┘  └──────────────┘
│
│  (continues: 3 columns × N rows)
│
└─────────────────────────────────────────────────────────────┘
```

### Drag & Drop Upload
```
┌──────────────────────────────────────┐
│ ╔════════════════════════════════╗   │
│ ║ No photos yet. Frank needs    ║   │
│ ║ his spotlight.                ║   │
│ ║                               ║   │
│ ║ [Upload photos →]             ║   │
│ ╚════════════════════════════════╝   │
│                                      │
│ (When dragging files over:)          │
│ ╔════════════════════════════════╗   │
│ ║ Drop photos to upload...       ║   │
│ ║ (border: warmth, bg: tinted)   ║   │
│ ╚════════════════════════════════╝   │
└──────────────────────────────────────┘
```

### Edit Photo Modal
```
┌──────────────────────────────────────────┐
│ Edit photo                           [×] │
├──────────────────────────────────────────┤
│                                          │
│  ┌─────────────────────────────────┐    │
│  │                                 │    │
│  │        [Photo Preview]          │    │
│  │         (h=128px, cover)        │    │
│  │                                 │    │
│  └─────────────────────────────────┘    │
│                                          │
│  Tags                                    │
│  [sleeping, park, close-up          ] │
│                                          │
│  Caption hint                            │
│  [What makes this photo special?]       │
│  ┌─────────────────────────────────┐    │
│  │(textarea, h=80px)               │    │
│  └─────────────────────────────────┘    │
│                                          │
│  [Cancel]  [Save]                        │
└──────────────────────────────────────────┘
```

### Delete Confirmation
```
┌──────────────────────────────────┐
│ Delete photo?                 │
├──────────────────────────────────┤
│ This action cannot be undone.    │
│                                  │
│ [Cancel]       [Delete]          │
└──────────────────────────────────┘
```

### Availability Toggle
- **Available (Active)**: Sage green pill button with checkmark
- **Unavailable (Inactive)**: Gray bordered button
- Overlay on photo thumbnail: dark semi-transparent + "Unavailable" text when toggled off

---

## Feature 2: Enhanced Content Queue (`/content`)

### Top Section with Queue Control
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  Content queue                [Pause queue] [Generate]  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ (When queue is paused:)                                 │
│ ╔═════════════════════════════════════════════════════╗ │
│ ║ Queue paused                                        ║ │
│ ║ No posts will be published until the queue is      ║ │
│ ║ resumed.                                            ║ │
│ ╚═════════════════════════════════════════════════════╝ │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ Filter: [all] [scheduled] [posted] [draft] [failed]    │
└─────────────────────────────────────────────────────────┘
```

### Post Card with Controls
```
┌─────────────────────────────────────────────────────────┐
│ [DRAFT] FRANK_PHOTO  Gratitude        Wed 12 Apr, 14:30 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ This beautiful sunset reminds us that every day with   │
│ Frank is a gift. Even the quiet moments matter.        │
│                                                         │
│ Score: 0.87                                            │
│                                                         │
│ [Skip] [Edit caption] [Regenerate] [×Delete]          │
│                                                         │
└─────────────────────────────────────────────────────────┘

(For SCHEDULED posts: no Skip button, but Regenerate available)
(For POSTED posts: only view on IG link, no edit/delete)
(For FAILED posts: Delete only)
```

### Edit Caption Modal
```
┌──────────────────────────────────────────┐
│ Edit caption                          [×] │
├──────────────────────────────────────────┤
│                                          │
│  Caption                                 │
│  ┌──────────────────────────────────┐   │
│  │ Current caption text here...     │   │
│  │ Multiple lines supported         │   │
│  └──────────────────────────────────┘   │
│                                          │
│  Hashtags                                │
│  [#greeting #motivation #franktime    ] │
│                                          │
│  [Cancel]  [Save]                        │
└──────────────────────────────────────────┘
```

### Delete Confirmation
```
┌──────────────────────────────────┐
│ Delete post?                  │
├──────────────────────────────────┤
│ This action cannot be undone.    │
│                                  │
│ [Cancel]       [Delete]          │
└──────────────────────────────────┘
```

### Button States
```
IDLE:       [Edit caption] - gray border, hover lifts
LOADING:    [Saving…] - opacity 40%, cursor default
SUCCESS:    Modal closes, list refreshes, new captions visible

PAUSE FLOW:
  Idle:    [Pause queue] - gray border
  Loading: […] - opacity 40%
  Paused:  [Resume queue] - sage green

  Then clicking Resume:
  Loading: […] - opacity 40%
  Resumed: [Pause queue] - back to gray
```

---

## Feature 3: Experiments Page with Create Modal

### Experiments Page Layout
```
┌─────────────────────────────────────────────────────────┐
│ Learn / Adapt                          [New experiment]  │
│ Thompson sampling across content features...            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Bandit state                                           │
│                                                         │
│  CAPTION_LENGTH_BUCKET                                  │
│  short      ███░░░░░░ 35%  150 pulls                    │
│  medium     █████░░░░ 52%  287 pulls                    │
│  long       ██░░░░░░░ 18%   89 pulls                    │
│  very_long  █░░░░░░░░  8%   42 pulls                    │
│                                                         │
│  HOOK_PATTERN                                           │
│  question   ██████░░░ 61%  420 pulls                    │
│  list       ████░░░░░ 39%  290 pulls                    │
│  (etc...)                                               │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Experiments                                            │
│                                                         │
│  ┌────────────────────────────────────────────────────┐ │
│  │ Question hooks vs statements      [RUNNING]        │ │
│  │ We believe questions drive engagement              │ │
│  │ Testing: hook_pattern · Variants: question, state  │ │
│  └────────────────────────────────────────────────────┘ │
│                                                         │
│  ┌────────────────────────────────────────────────────┐ │
│  │ Short captions experiment         [CONCLUDED]      │ │
│  │ Shorter content reduces friction                   │ │
│  │ Testing: caption_length · Variants: short, medium  │ │
│  │ Winner: short · confidence 89%                      │ │
│  └────────────────────────────────────────────────────┘ │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Create Experiment Modal
```
┌──────────────────────────────────────────────────┐
│ New experiment                               [×]  │
├──────────────────────────────────────────────────┤
│                                                  │
│  Name                                            │
│  [Question hooks vs statements               ]  │
│                                                  │
│  Hypothesis                                      │
│  ┌────────────────────────────────────────────┐  │
│  │ We believe questions drive higher         │  │
│  │ engagement by creating immediate invite   │  │
│  │ to answer / comment.                      │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
│  Feature under test                              │
│  [▼ Hook pattern              ]                  │
│    - Hook pattern (selected)                     │
│    - Caption length bucket                       │
│    - Posting hour                                │
│    - Day of week                                 │
│                                                  │
│  Pillar (optional)                               │
│  [▼ All pillars              ]                   │
│    - All pillars (selected)                      │
│    - Gratitude                                   │
│    - Stories                                     │
│                                                  │
│  Variants                                        │
│  [question                    ]                  │
│  [statement                   ]                  │
│  [+ Add variant]  (clickable if < 4)             │
│                                                  │
│  Posts per variant                               │
│  [3                           ]                  │
│                                                  │
│  [Cancel]  [Create]                              │
│                                                  │
└──────────────────────────────────────────────────┘
```

### Variant Management
```
Min state (2 variants):
[variant 1          ]
[variant 2          ]
[+ Add variant]  (enabled)

Mid state (3 variants):
[variant 1          ]
[variant 2          ]
[variant 3          ] [×]
[+ Add variant]  (enabled)

Max state (4 variants):
[variant 1          ]
[variant 2          ]
[variant 3          ] [×]
[variant 4          ] [×]
(+ Add variant disabled)
```

### Experiment Status Badges
```
RUNNING:    [RUNNING] - warmth (tan) background
CONCLUDED:  [CONCLUDED] - sage (green) background
ABORTED:    [ABORTED] - rust (red) background
```

### Form Validation
```
Empty name:    Alert "Name and hypothesis are required"
Empty variants: Alert "All variants must be filled"
Success:       Modal closes, new experiment appears at top
Error:         Alert with error message (e.g., API failure)
Loading:       Create button shows "Creating…", disabled
```

---

## Component Details

### Colors Used (Tailwind Custom Palette)
```
Primary Actions:      bg-ink text-paper         #1a1a1a on #faf8f5
Secondary Actions:    border-muted text-muted   borders & gray text
Active/Available:     bg-sage text-paper        #8a9a8b on white
Warnings/Paused:      bg-rust text-paper        #c17b5c on white
Accents:              bg-warmth text-ink        #e8d5c4 on #1a1a1a
Borders:              border-[rgba...]          semi-transparent ink
Hover States:         hover:bg-opacity-80       for buttons
                      hover:bg-[rgba(26,26,26,0.04)]  for borders
```

### Spacing & Layout
```
Page padding:         p-8 (main area)
Card padding:         p-4
Modal padding:        p-6
Gap between items:    gap-2, gap-3, gap-4 (flex)
                      space-y-3 (flex column)
Border radius:        rounded-md, rounded-lg
Font sizes:           text-xs (labels), text-sm (body), text-lg (headers)
Font families:        font-serif (headers), default sans (body)
```

### Responsive Behavior
```
Photos grid:    grid-cols-3 (desktop) → grid-cols-1 (mobile)
Modals:         max-w-2xl (experiment), max-w-md (photo)
Buttons:        flex-1 (equal width in groups)
Action buttons: text-xs, px-2 py-1 (compact spacing)
Overflow:       max-h-[90vh] overflow-y-auto (modals on mobile)
Padding:        p-4 (modals on mobile for margins)
```

---

## Interaction Patterns

### Photo Upload
1. User clicks "Add photos" or drags files
2. File input opens (or drop zone highlights)
3. User selects files (multiple allowed)
4. Upload begins, button shows "Uploading…"
5. Grid refreshes with new photos
6. No page reload, optimistic updates

### Edit Caption
1. User clicks "Edit caption" on post
2. Modal opens with current caption/hashtags
3. User edits fields
4. User clicks "Save"
5. Button shows "Saving…"
6. Modal closes, list refreshes
7. New caption visible immediately

### Regenerate Post
1. User clicks "Regenerate"
2. Confirmation dialog appears
3. User confirms
4. API request to /api/posts/[id]/regenerate
5. Old post marked as "skipped"
6. New post created by pipeline
7. List refreshes with new post at top

### Queue Pause/Resume
1. User clicks "Pause queue"
2. Button text changes to "Resume queue"
3. Button color changes to sage green
4. Red warning banner appears: "Queue paused"
5. All scheduled posts frozen
6. User clicks "Resume queue"
7. Button reverts, banner disappears
8. Posts resume normal scheduling

### Create Experiment
1. User clicks "New experiment"
2. Modal opens with empty form
3. User fills name, hypothesis, feature, variants
4. User optionally selects pillar
5. User clicks "Create"
6. Form validates (all required fields present)
7. API call to POST /api/experiments
8. Modal closes
9. New experiment appears at top of list with [RUNNING] badge

---

## Mobile Responsiveness

### Photo Grid
- Desktop: 3 columns with gap-4
- Tablet: 2 columns
- Mobile: 1 column (full width - padding)

### Modals
- Desktop: centered, max-width
- Mobile: full viewport with p-4 margins, max-h-[90vh] scroll

### Buttons
- Desktop: full width on modals, inline elsewhere
- Mobile: stack vertically with 100% width
- Touch targets: min 44px height maintained

### Filters & Controls
- Desktop: flex row
- Mobile: wrap or scroll horizontally

---

## Accessibility Notes

- All buttons have :hover states
- Modals use semantic <dialog> or overlay pattern
- Forms have proper <label> associations
- Color not sole indicator (text + icons)
- Loading states clearly indicated
- Disabled states show reduced opacity
- Focus states implicit with Tailwind defaults

---

## Animation & Transitions

- Button hover: bg-opacity-80 (instant)
- Icon transitions: smooth color change
- Modal appearance: instant (no animation)
- List refresh: instant (no stagger)
- Badge colors: instant on status change
- Drag-over effect: border color instant change

