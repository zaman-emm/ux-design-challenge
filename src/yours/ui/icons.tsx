import {
  ArrowCounterClockwise,
  ArrowElbowDownRight,
  ArrowUUpLeft,
  CalendarDots,
  CaretDown,
  ChatsCircle,
  Check as PCheck,
  CheckCircle as PCheckCircle,
  CircleDashed,
  MinusCircle,
  ClipboardText,
  Clock as PClock,
  Copy as PCopy,
  DownloadSimple,
  Eye as PEye,
  FileText as PFileText,
  type Icon,
  type IconProps,
  LinkSimple,
  ListChecks as PListChecks,
  PencilSimple,
  Prohibit,
  Question,
  ShieldCheck as PShieldCheck,
  Sparkle,
  Trash as PTrash,
  Warning,
  X as PX,
  XCircle,
} from '@phosphor-icons/react';

/**
 * One icon family for the whole review: Phosphor (MIT, phosphoricons.com). Small glyphs that
 * sit in text use the bold weight so they hold up at 14px next to 12–13px type, the way SF
 * Symbols match their weight to the text; the change-type icons use duotone, the one place an
 * icon carries a little color.
 */
const as = (I: Icon, weight: IconProps['weight'] = 'bold') => {
  const Glyph = (p: IconProps) => <I weight={weight} {...p} />;
  Glyph.displayName = I.displayName;
  return Glyph;
};

export type IconType = ReturnType<typeof as>;

// In-text glyphs
export const AlertTriangle = as(Warning);
export const CalendarClock = as(CalendarDots);
export const Check = as(PCheck);
export const CheckCircle2 = as(PCheckCircle, 'fill');
export const ChevronDown = as(CaretDown);
export const CircleSlash = as(Prohibit);
export const Clock = as(PClock);
export const Copy = as(PCopy);
export const CornerDownRight = as(ArrowElbowDownRight);
export const Download = as(DownloadSimple);
export const Eye = as(PEye);
export const HelpCircle = as(Question);
export const Link2 = as(LinkSimple);
export const ListChecks = as(PListChecks);
export const Pencil = as(PencilSimple);
export const RotateCcw = as(ArrowCounterClockwise);
export const ShieldCheck = as(PShieldCheck);
export const Sparkles = as(Sparkle, 'fill');
export const Trash2 = as(PTrash);
export const Undo2 = as(ArrowUUpLeft);
export const X = as(PX);

// Where each change stands, in the card's progress strip
export const StateApproved = as(PCheckCircle, 'fill');
export const StateDeleting = as(PTrash, 'fill');
export const StateLeft = as(MinusCircle, 'fill');
export const StateRejected = as(XCircle, 'fill');
export const StateHeld = as(PClock, 'fill');
export const StateOpen = as(CircleDashed, 'bold');

// Change types: what kind of thing in the course each change touches
export const ClipboardList = as(ClipboardText, 'duotone');
export const MessagesSquare = as(ChatsCircle, 'duotone');
export const FileText = as(PFileText, 'duotone');
export const TrashType = as(PTrash, 'duotone');
