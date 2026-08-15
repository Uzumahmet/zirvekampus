import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@tiptap/react';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading, Heading1, Heading2, Heading3, Heading4, Heading5, Heading6,
  List, ListOrdered, ListChecks,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Quote,
  Link2, ImagePlus, GitFork, Undo2, Redo2, Copy, RemoveFormatting,
  Maximize2, Minimize2, FileCode2, Type, Sparkles, FileText,
  FileType, LayoutGrid, Upload, FileUp, Minus, Scissors, Table2,
  Palette, Highlighter, ChevronDown, IndentIncrease, IndentDecrease,
  FileDown, FilePlus, ChevronsUpDown, FoldVertical, UnfoldVertical, Loader2,
  Search, Paintbrush
} from 'lucide-react';

import { uploadEditorImage } from '@/lib/firebase/storage-utils';
import { exportToPdf } from './utils/exportToPdf';
import { exportToDocx } from './utils/exportToDocx';
import { importDocumentFromFile, sanitizeWordHtml } from './utils/importDocument';
import TableGridSelector from './nodes/TableGridSelector';
import { useToast } from '@/components/ui/toast';
import { usePrompt } from '@/components/ui/prompt-modal';
import { applyHeadingToSelection } from './utils/headingUtils';

interface RibbonToolbarProps {
  editor: Editor | null;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onOpenSearch?: () => void;
  isFormatPainterActive?: boolean;
  onToggleFormatPainter?: () => void;
  onPublish?: () => void;
  onSaveDraft?: () => void;
  isPending?: boolean;
  publishButtonText?: string;
  isCaptionFocused?: boolean;
}


const FONT_FAMILIES = [
  { name: 'Abel', value: 'Abel, sans-serif' },
  { name: 'Abril Fatface', value: 'Abril Fatface, serif' },
  { name: 'Acme', value: 'Acme, sans-serif' },
  { name: 'Actor', value: 'Actor, sans-serif' },
  { name: 'Adamina', value: 'Adamina, serif' },
  { name: 'Advent Pro', value: 'Advent Pro, sans-serif' },
  { name: 'Aguafina Script', value: 'Aguafina Script, cursive' },
  { name: 'Aladin', value: 'Aladin, cursive' },
  { name: 'Alata', value: 'Alata, sans-serif' },
  { name: 'Alex Brush', value: 'Alex Brush, cursive' },
  { name: 'Alfa Slab One', value: 'Alfa Slab One, display' },
  { name: 'Alice', value: 'Alice, serif' },
  { name: 'Alike', value: 'Alike, serif' },
  { name: 'Allura', value: 'Allura, cursive' },
  { name: 'Amatic SC', value: 'Amatic SC, cursive' },
  { name: 'Amethysta', value: 'Amethysta, serif' },
  { name: 'Amiri', value: 'Amiri, serif' },
  { name: 'Amita', value: 'Amita, cursive' },
  { name: 'Anaheim', value: 'Anaheim, sans-serif' },
  { name: 'Andika', value: 'Andika, sans-serif' },
  { name: 'Anonymous Pro', value: 'Anonymous Pro, monospace' },
  { name: 'Antic', value: 'Antic, sans-serif' },
  { name: 'Antic Didone', value: 'Antic Didone, serif' },
  { name: 'Anton', value: 'Anton, sans-serif' },
  { name: 'Arapey', value: 'Arapey, serif' },
  { name: 'Arbutus Slab', value: 'Arbutus Slab, serif' },
  { name: 'Architects Daughter', value: 'Architects Daughter, cursive' },
  { name: 'Archivo', value: 'Archivo, sans-serif' },
  { name: 'Archivo Black', value: 'Archivo Black, sans-serif' },
  { name: 'Archivo Narrow', value: 'Archivo Narrow, sans-serif' },
  { name: 'Aref Ruqaa', value: 'Aref Ruqaa, serif' },
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Arimo', value: 'Arimo, sans-serif' },
  { name: 'Armata', value: 'Armata, sans-serif' },
  { name: 'Arsenal', value: 'Arsenal, sans-serif' },
  { name: 'Artifika', value: 'Artifika, serif' },
  { name: 'Arvo', value: 'Arvo, serif' },
  { name: 'Arya', value: 'Arya, sans-serif' },
  { name: 'Asap', value: 'Asap, sans-serif' },
  { name: 'Asap Condensed', value: 'Asap Condensed, sans-serif' },
  { name: 'Asar', value: 'Asar, serif' },
  { name: 'Asset', value: 'Asset, display' },
  { name: 'Assistant', value: 'Assistant, sans-serif' },
  { name: 'Astloch', value: 'Astloch, cursive' },
  { name: 'Atomic Age', value: 'Atomic Age, display' },
  { name: 'Aubrey', value: 'Aubrey, cursive' },
  { name: 'Audiowide', value: 'Audiowide, display' },
  { name: 'Autour One', value: 'Autour One, display' },
  { name: 'Average', value: 'Average, serif' },
  { name: 'Bebas Neue', value: 'Bebas Neue, sans-serif' },
  { name: 'Belgrano', value: 'Belgrano, serif' },
  { name: 'Belleza', value: 'Belleza, sans-serif' },
  { name: 'Benne', value: 'Benne, serif' },
  { name: 'Bentham', value: 'Bentham, serif' },
  { name: 'Berkshire Swash', value: 'Berkshire Swash, cursive' },
  { name: 'Bevan', value: 'Bevan, display' },
  { name: 'Bigelow Rules', value: 'Bigelow Rules, cursive' },
  { name: 'Bigshot One', value: 'Bigshot One, display' },
  { name: 'Bilbo', value: 'Bilbo, cursive' },
  { name: 'BioRhyme', value: 'BioRhyme, serif' },
  { name: 'Biryani', value: 'Biryani, sans-serif' },
  { name: 'Bitter', value: 'Bitter, serif' },
  { name: 'Black Ops One', value: 'Black Ops One, display' },
  { name: 'Bodoni Moda', value: 'Bodoni Moda, serif' },
  { name: 'Bokor', value: 'Bokor, display' },
  { name: 'Bonbon', value: 'Bonbon, cursive' },
  { name: 'Boogaloo', value: 'Boogaloo, display' },
  { name: 'Bowlby One', value: 'Bowlby One, display' },
  { name: 'Bree Serif', value: 'Bree Serif, serif' },
  { name: 'Bungee', value: 'Bungee, display' },
  { name: 'Cabin', value: 'Cabin, sans-serif' },
  { name: 'Cabin Sketch', value: 'Cabin Sketch, cursive' },
  { name: 'Caesar Dressing', value: 'Caesar Dressing, display' },
  { name: 'Cagliostro', value: 'Cagliostro, sans-serif' },
  { name: 'Cairo', value: 'Cairo, sans-serif' },
  { name: 'Calibri', value: 'Calibri, sans-serif' },
  { name: 'Cambria', value: 'Cambria, serif' },
  { name: 'Candal', value: 'Candal, sans-serif' },
  { name: 'Cantarell', value: 'Cantarell, sans-serif' },
  { name: 'Cantata One', value: 'Cantata One, serif' },
  { name: 'Capriola', value: 'Capriola, sans-serif' },
  { name: 'Cardo', value: 'Cardo, serif' },
  { name: 'Carme', value: 'Carme, sans-serif' },
  { name: 'Carrois Gothic', value: 'Carrois Gothic, sans-serif' },
  { name: 'Caveat', value: 'Caveat, cursive' },
  { name: 'Cedarville Cursive', value: 'Cedarville Cursive, cursive' },
  { name: 'Chakra Petch', value: 'Chakra Petch, sans-serif' },
  { name: 'Changa', value: 'Changa, sans-serif' },
  { name: 'Chango', value: 'Chango, display' },
  { name: 'Chewy', value: 'Chewy, cursive' },
  { name: 'Chivo', value: 'Chivo, sans-serif' },
  { name: 'Cinzel', value: 'Cinzel, serif' },
  { name: 'Coda', value: 'Coda, display' },
  { name: 'Comfortaa', value: 'Comfortaa, cursive' },
  { name: 'Comic Neue', value: 'Comic Neue, sans-serif' },
  { name: 'Comic Sans MS', value: 'Comic Sans MS, cursive' },
  { name: 'Concert One', value: 'Concert One, display' },
  { name: 'Cookie', value: 'Cookie, cursive' },
  { name: 'Cormorant Garamond', value: 'Cormorant Garamond, serif' },
  { name: 'Courgette', value: 'Courgette, cursive' },
  { name: 'Courier New', value: 'Courier New, monospace' },
  { name: 'Cousine', value: 'Cousine, monospace' },
  { name: 'Covered By Your Grace', value: 'Covered By Your Grace, cursive' },
  { name: 'Creepster', value: 'Creepster, display' },
  { name: 'Crimson Text', value: 'Crimson Text, serif' },
  { name: 'Croissant One', value: 'Croissant One, display' },
  { name: 'Cuprum', value: 'Cuprum, sans-serif' },
  { name: 'DM Sans', value: 'DM Sans, sans-serif' },
  { name: 'DM Serif Display', value: 'DM Serif Display, serif' },
  { name: 'Dancing Script', value: 'Dancing Script, cursive' },
  { name: 'Delius', value: 'Delius, cursive' },
  { name: 'Devonshire', value: 'Devonshire, cursive' },
  { name: 'Didact Gothic', value: 'Didact Gothic, sans-serif' },
  { name: 'Diplomata', value: 'Diplomata, display' },
  { name: 'Doppio One', value: 'Doppio One, sans-serif' },
  { name: 'Dorsa', value: 'Dorsa, display' },
  { name: 'Dosis', value: 'Dosis, sans-serif' },
  { name: 'EB Garamond', value: 'EB Garamond, serif' },
  { name: 'Eagle Lake', value: 'Eagle Lake, display' },
  { name: 'Economica', value: 'Economica, sans-serif' },
  { name: 'Eczar', value: 'Eczar, serif' },
  { name: 'El Messiri', value: 'El Messiri, sans-serif' },
  { name: 'Electrolize', value: 'Electrolize, sans-serif' },
  { name: 'Elsie', value: 'Elsie, display' },
  { name: 'Emblema One', value: 'Emblema One, display' },
  { name: 'Emilys Candy', value: 'Emilys Candy, display' },
  { name: 'Engagement', value: 'Engagement, cursive' },
  { name: 'Enriqueta', value: 'Enriqueta, serif' },
  { name: 'Erica One', value: 'Erica One, display' },
  { name: 'Esteban', value: 'Esteban, serif' },
  { name: 'Exo 2', value: 'Exo 2, sans-serif' },
  { name: 'Fascinate', value: 'Fascinate, display' },
  { name: 'Fauna One', value: 'Fauna One, serif' },
  { name: 'Federant', value: 'Federant, display' },
  { name: 'Federo', value: 'Federo, sans-serif' },
  { name: 'Felipa', value: 'Felipa, cursive' },
  { name: 'Fenix', value: 'Fenix, serif' },
  { name: 'Fira Code', value: 'Fira Code, monospace' },
  { name: 'Fira Sans', value: 'Fira Sans, sans-serif' },
  { name: 'Flavors', value: 'Flavors, cursive' },
  { name: 'Fondamento', value: 'Fondamento, cursive' },
  { name: 'Fontdiner Swanky', value: 'Fontdiner Swanky, display' },
  { name: 'Forum', value: 'Forum, display' },
  { name: 'Francois One', value: 'Francois One, sans-serif' },
  { name: 'Fredericka the Great', value: 'Fredericka the Great, display' },
  { name: 'Fredoka', value: 'Fredoka, sans-serif' },
  { name: 'Freehand', value: 'Freehand, cursive' },
  { name: 'Fresca', value: 'Fresca, sans-serif' },
  { name: 'Frijole', value: 'Frijole, display' },
  { name: 'Fugaz One', value: 'Fugaz One, display' },
  { name: 'Garamond', value: 'Garamond, serif' },
  { name: 'Geostar', value: 'Geostar, display' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Germania One', value: 'Germania One, display' },
  { name: 'Glass Antiqua', value: 'Glass Antiqua, display' },
  { name: 'Glegoo', value: 'Glegoo, serif' },
  { name: 'Gloria Hallelujah', value: 'Gloria Hallelujah, cursive' },
  { name: 'Goblin One', value: 'Goblin One, display' },
  { name: 'Gochi Hand', value: 'Gochi Hand, cursive' },
  { name: 'Gorditas', value: 'Gorditas, display' },
  { name: 'Goudy Bookletter 1911', value: 'Goudy Bookletter 1911, serif' },
  { name: 'Grand Hotel', value: 'Grand Hotel, cursive' },
  { name: 'Great Vibes', value: 'Great Vibes, cursive' },
  { name: 'Gruppo', value: 'Gruppo, display' },
  { name: 'Gudea', value: 'Gudea, sans-serif' },
  { name: 'Gurjada', value: 'Gurjada, serif' },
  { name: 'Habibi', value: 'Habibi, serif' },
  { name: 'Hammersmith One', value: 'Hammersmith One, sans-serif' },
  { name: 'Handlee', value: 'Handlee, cursive' },
  { name: 'Happy Monkey', value: 'Happy Monkey, display' },
  { name: 'Headland One', value: 'Headland One, serif' },
  { name: 'Heebo', value: 'Heebo, sans-serif' },
  { name: 'Henny Penny', value: 'Henny Penny, display' },
  { name: 'Herr Von Muellerhoff', value: 'Herr Von Muellerhoff, cursive' },
  { name: 'Hind', value: 'Hind, sans-serif' },
  { name: 'Holtwood One SC', value: 'Holtwood One SC, display' },
  { name: 'Homemade Apple', value: 'Homemade Apple, cursive' },
  { name: 'Inconsolata', value: 'Inconsolata, monospace' },
  { name: 'Inter', value: 'Inter, sans-serif' },
  { name: 'Italianno', value: 'Italianno, cursive' },
  { name: 'Jacques Francois', value: 'Jacques Francois, serif' },
  { name: 'JetBrains Mono', value: 'JetBrains Mono, monospace' },
  { name: 'Jim Nightshade', value: 'Jim Nightshade, cursive' },
  { name: 'Jockey One', value: 'Jockey One, display' },
  { name: 'Jolly Lodger', value: 'Jolly Lodger, display' },
  { name: 'Josefin Sans', value: 'Josefin Sans, sans-serif' },
  { name: 'Jura', value: 'Jura, sans-serif' },
  { name: 'Just Another Hand', value: 'Just Another Hand, cursive' },
  { name: 'Just Me Again Down Here', value: 'Just Me Again Down Here, cursive' },
  { name: 'Kadwa', value: 'Kadwa, serif' },
  { name: 'Kalam', value: 'Kalam, cursive' },
  { name: 'Kameron', value: 'Kameron, serif' },
  { name: 'Kanit', value: 'Kanit, sans-serif' },
  { name: 'Kantumruy', value: 'Kantumruy, sans-serif' },
  { name: 'Karla', value: 'Karla, sans-serif' },
  { name: 'Karma', value: 'Karma, serif' },
  { name: 'Katibeh', value: 'Katibeh, display' },
  { name: 'Kaushan Script', value: 'Kaushan Script, cursive' },
  { name: 'Lato', value: 'Lato, sans-serif' },
  { name: 'Lexend', value: 'Lexend, sans-serif' },
  { name: 'Libre Baskerville', value: 'Libre Baskerville, serif' },
  { name: 'Libre Franklin', value: 'Libre Franklin, sans-serif' },
  { name: 'Lobster', value: 'Lobster, cursive' },
  { name: 'Lora', value: 'Lora, serif' },
  { name: 'Manrope', value: 'Manrope, sans-serif' },
  { name: 'Marcellus', value: 'Marcellus, serif' },
  { name: 'Merriweather', value: 'Merriweather, serif' },
  { name: 'Montserrat', value: 'Montserrat, sans-serif' },
  { name: 'Mukta', value: 'Mukta, sans-serif' },
  { name: 'Mulish', value: 'Mulish, sans-serif' },
  { name: 'Nanum Gothic', value: 'Nanum Gothic, sans-serif' },
  { name: 'Noto Sans', value: 'Noto Sans, sans-serif' },
  { name: 'Noto Serif', value: 'Noto Serif, serif' },
  { name: 'Nunito', value: 'Nunito, sans-serif' },
  { name: 'Nunito Sans', value: 'Nunito Sans, sans-serif' },
  { name: 'Open Sans', value: 'Open Sans, sans-serif' },
  { name: 'Oswald', value: 'Oswald, sans-serif' },
  { name: 'Outfit', value: 'Outfit, sans-serif' },
  { name: 'Overpass', value: 'Overpass, sans-serif' },
  { name: 'Pacifico', value: 'Pacifico, cursive' },
  { name: 'Permanent Marker', value: 'Permanent Marker, cursive' },
  { name: 'Playfair Display', value: 'Playfair Display, serif' },
  { name: 'Poppins', value: 'Poppins, sans-serif' },
  { name: 'Prompt', value: 'Prompt, sans-serif' },
  { name: 'PT Sans', value: 'PT Sans, sans-serif' },
  { name: 'PT Serif', value: 'PT Serif, serif' },
  { name: 'Quicksand', value: 'Quicksand, sans-serif' },
  { name: 'Rajdhani', value: 'Rajdhani, sans-serif' },
  { name: 'Raleway', value: 'Raleway, sans-serif' },
  { name: 'Red Hat Display', value: 'Red Hat Display, sans-serif' },
  { name: 'Righteous', value: 'Righteous, display' },
  { name: 'Roboto', value: 'Roboto, sans-serif' },
  { name: 'Roboto Condensed', value: 'Roboto Condensed, sans-serif' },
  { name: 'Roboto Mono', value: 'Roboto Mono, monospace' },
  { name: 'Roboto Slab', value: 'Roboto Slab, serif' },
  { name: 'Rubik', value: 'Rubik, sans-serif' },
  { name: 'Sacramento', value: 'Sacramento, cursive' },
  { name: 'Saira', value: 'Saira, sans-serif' },
  { name: 'Satisfy', value: 'Satisfy, cursive' },
  { name: 'Shadows Into Light', value: 'Shadows Into Light, cursive' },
  { name: 'Source Code Pro', value: 'Source Code Pro, monospace' },
  { name: 'Source Sans 3', value: 'Source Sans 3, sans-serif' },
  { name: 'Source Serif 4', value: 'Source Serif 4, serif' },
  { name: 'Space Grotesk', value: 'Space Grotesk, sans-serif' },
  { name: 'Spectral', value: 'Spectral, serif' },
  { name: 'Teko', value: 'Teko, sans-serif' },
  { name: 'Times New Roman', value: 'Times New Roman, serif' },
  { name: 'Titillium Web', value: 'Titillium Web, sans-serif' },
  { name: 'Ubuntu', value: 'Ubuntu, sans-serif' },
  { name: 'Varela Round', value: 'Varela Round, sans-serif' },
  { name: 'Vollkorn', value: 'Vollkorn, serif' },
  { name: 'Work Sans', value: 'Work Sans, sans-serif' },
  { name: 'Yanone Kaffeesatz', value: 'Yanone Kaffeesatz, sans-serif' },
  { name: 'Zilla Slab', value: 'Zilla Slab, serif' },
];

const FONT_SIZES = [
  { name: '12', value: '12px' },
  { name: '14', value: '14px' },
  { name: '16', value: '16px' },
  { name: '18', value: '18px' },
  { name: '20', value: '20px' },
  { name: '24', value: '24px' },
  { name: '32', value: '32px' },
  { name: '48', value: '48px' },
];

const TEXT_COLORS = [
  '#000000', '#434343', '#666666', '#999999',
  '#dc2626', '#ea580c', '#d97706', '#65a30d',
  '#0891b2', '#2563eb', '#7c3aed', '#db2777',
];

const HIGHLIGHT_COLORS = [
  { name: 'Sarı', value: '#fef08a' },
  { name: 'Yeşil', value: '#bbf7d0' },
  { name: 'Mavi', value: '#bfdbfe' },
  { name: 'Pembe', value: '#fecdd3' },
  { name: 'Mor', value: '#e9d5ff' },
];

const CODE_LANGUAGES = [
  { name: 'JavaScript', value: 'javascript' },
  { name: 'TypeScript', value: 'typescript' },
  { name: 'Python', value: 'python' },
  { name: 'HTML', value: 'html' },
  { name: 'CSS', value: 'css' },
  { name: 'JSON', value: 'json' },
  { name: 'Bash / Shell', value: 'bash' },
  { name: 'SQL', value: 'sql' },
  { name: 'Java', value: 'java' },
  { name: 'C++', value: 'cpp' },
  { name: 'C#', value: 'csharp' },
  { name: 'PHP', value: 'php' },
  { name: 'Go', value: 'go' },
  { name: 'Rust', value: 'rust' },
  { name: 'Markdown', value: 'markdown' },
  { name: 'YAML', value: 'yaml' },
  { name: 'Dockerfile', value: 'dockerfile' },
];

export default function RibbonToolbar({
  editor,
  isFullscreen,
  onToggleFullscreen,
  onOpenSearch,
  isFormatPainterActive = false,
  onToggleFormatPainter,
  onPublish,
  onSaveDraft,
  isPending = false,
  publishButtonText,
  isCaptionFocused = false,
}: RibbonToolbarProps) {

  const { toast } = useToast();
  const prompt = usePrompt();
  const [activeTab, setActiveTab] = useState<'giris' | 'ekle' | 'disa-aktar'>('giris');
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  
  const [showTextColorPicker, setShowTextColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showTableGrid, setShowTableGrid] = useState(false);
  const [showCodeLangMenu, setShowCodeLangMenu] = useState(false);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(event.target as Node)) {
        setShowTextColorPicker(false);
        setShowHighlightPicker(false);
        setShowTableGrid(false);
        setShowCodeLangMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [uploadingImageInfo, setUploadingImageInfo] = useState<{
    isUploading: boolean;
    progress: number;
    fileName?: string;
  } | null>(null);

  if (!editor) return null;

  const handleDocumentImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const importedData = await importDocumentFromFile(file);
      if (importedData && importedData.html) {
        const cleanHtml = sanitizeWordHtml(importedData.html);
        editor.commands.setContent(cleanHtml);
        toast('Doküman içeriği başarıyla aktarıldı.', 'success');
      }
    } catch (error: unknown) {
      console.error('Import error:', error);
      const errorMessage = (error as Error)?.message || 'Dosya içe aktarılırken bir hata oluştu.';
      toast(errorMessage, 'error');
    } finally {
      setImporting(false);
      if (importInputRef.current) {
        importInputRef.current.value = '';
      }
    }
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const { selection } = editor.state;
        const { $from } = selection;
        const isParentParagraph = $from.parent.type.name === 'paragraph';
        const isParentEmpty = isParentParagraph && $from.parent.content.size === 0;

        const imageJSON = {
          type: 'customImage',
          attrs: {
            src: dataUrl,
            alt: file.name,
            isUploading: false,
            uploadProgress: 100,
            alignment: 'center',
          },
        };

        if (isParentEmpty) {
          const pos = $from.before($from.depth);
          editor
            .chain()
            .focus()
            .insertContentAt({ from: pos, to: pos + $from.parent.nodeSize }, imageJSON)
            .run();
        } else {
          editor
            .chain()
            .focus()
            .splitBlock()
            .insertContent(imageJSON)
            .run();
        }
      };
      reader.readAsDataURL(file);
    } catch (error: unknown) {
      console.error('Görsel ekleme hatası:', error);
      toast('Görsel eklenirken bir hata oluştu.', 'error');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInsertCodeBlock = (lang?: string) => {
    if (!editor) return;
    const selectedLang = lang || '';

    const { selection } = editor.state;
    const { $from } = selection;
    const isParentParagraph = $from.parent.type.name === 'paragraph';
    const isParentEmpty = isParentParagraph && $from.parent.content.size === 0;

    const codeBlockJSON = {
      type: 'codeBlock',
      attrs: {
        language: selectedLang,
        alignment: 'center',
        width: '100%',
        showLineNumbers: true,
        title: '',
      },
    };

    if (isParentEmpty) {
      const pos = $from.before($from.depth);
      editor
        .chain()
        .focus()
        .insertContentAt({ from: pos, to: pos + $from.parent.nodeSize }, codeBlockJSON)
        .run();
    } else {
      editor
        .chain()
        .focus()
        .splitBlock()
        .insertContent(codeBlockJSON)
        .run();
    }

    // Ensure trailing paragraph if inserted at document end
    try {
      const { doc } = editor.state;
      const lastNode = doc.lastChild;
      if (lastNode && lastNode.type.name !== 'paragraph') {
        editor.chain().insertContentAt(doc.content.size, { type: 'paragraph' }).run();
      }
    } catch {
      // ignore boundary check errors
    }
  };

  const handleSetLink = async () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = await prompt({
      title: 'Bağlantı Ekle / Düzenle',
      message: 'Makalenize eklemek istediğiniz URL adresini girin:',
      defaultValue: previousUrl || '',
      placeholder: 'https://example.com',
      confirmText: 'Bağlantıyı Uygula',
      cancelText: 'İptal',
    });

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const handleExportPdf = async () => {
    try {
      setExporting(true);
      toast('PDF dokümanı hazırlanıyor...', 'info');
      const success = await exportToPdf(editor);
      if (success) {
        toast('PDF başarıyla indirildi.', 'success');
      } else {
        toast('PDF dışa aktarılırken bir sorun oluştu.', 'error');
      }
    } catch (error) {
      console.error('PDF export error:', error);
      toast('PDF dışa aktarılırken bir hata oluştu.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportDocx = async () => {
    try {
      setExporting(true);
      toast('Word (.docx) dokümanı hazırlanıyor...', 'info');
      const success = await exportToDocx(editor);
      if (success) {
        toast('Word dosyası başarıyla indirildi.', 'success');
      } else {
        toast('Word dosyası dışa aktarılırken bir sorun oluştu.', 'error');
      }
    } catch (error) {
      console.error('Word export error:', error);
      toast('Word dosyası dışa aktarılırken bir hata oluştu.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleInsertTable = (rows: number, cols: number) => {
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
  };

  const handleToggleQuote = () => {
    if (!editor) return;

    if (editor.isActive('blockquote')) {
      editor.chain().focus().lift('blockquote').run();
      return;
    }

    const { selection } = editor.state;
    const { empty, $from } = selection;

    if (empty) {
      const isParentEmpty = $from.parent.content.size === 0;
      if (isParentEmpty) {
        editor.chain().focus().setBlockquote().run();
      } else {
        editor.chain().focus().splitBlock().setBlockquote().run();
      }
    } else {
      editor.chain().focus().toggleBlockquote().run();
    }
  };

  // Ortak butonu stili
  const btnClass = (isActive = false) =>
    `p-2 rounded-lg transition-colors flex items-center justify-center ${
      isActive
        ? 'bg-[#8b2635] text-white shadow-sm'
        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
    }`;

  const tabBtnClass = (isActive = false) =>
    `px-4 py-1.5 text-sm font-medium transition-all rounded-t-lg -mb-[1px] relative z-10 ${
      isActive
        ? 'bg-card text-[#8b2635] border-t-2 border-[#8b2635] border-x border-border shadow-sm'
        : 'text-muted-foreground hover:bg-secondary/50 border border-transparent'
    }`;

  const groupDividerClass = "flex flex-col items-center pr-5 mr-5 border-r border-border/60";
  const groupLabelClass = "text-[9px] font-bold text-muted-foreground/50 uppercase tracking-wider mt-1";

  return (
    <div
      ref={toolbarRef}
      className={`w-full bg-card border-b border-border shadow-md sticky ${
        isFullscreen ? 'top-0' : 'top-16'
      } z-30 select-none transition-all duration-300 ${
        isCaptionFocused
          ? 'opacity-20 pointer-events-none filter blur-[0.5px] bg-transparent'
          : 'opacity-100'
      }`}
    >
      {isCaptionFocused && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-card/60 backdrop-blur-sm rounded-t-2xl border border-amber-500/30 p-2 animate-in fade-in">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-500 text-xs font-medium shadow-lg">
            <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
            <span>📷 Görsel Alt Yazısı Seçili — Üst Sekme Şeffaf (Sağ Tık Yaparak Alt Yazı Menüsünü Açabilirsiniz)</span>
          </div>
        </div>
      )}
      {/* Gizli dosya seçici inputlar */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleImageFileSelect}
        className="hidden"
      />
      <input
        type="file"
        accept=".docx,.pdf,.md,.txt"
        ref={importInputRef}
        onChange={handleDocumentImport}
        className="hidden"
      />

      {/* TOP BAR: TABS & QUICK TOOLS */}
      <div className="flex flex-wrap items-center justify-between px-4 pt-2 border-b border-border/40 bg-card/60 gap-2">
        {/* Left: Tabs */}
        <div className="flex items-center gap-1">
          {/* Brand Badge */}
          <div className="ribbon-brand-gradient bg-gradient-to-r from-[#4a1420] to-[#8b2635] flex items-center gap-1.5 px-3 py-1 font-bold text-xs text-white rounded-t-lg mr-2 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ZİRVE WORD CMS</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('giris')}
            className={tabBtnClass(activeTab === 'giris')}
          >
            Giriş
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ekle')}
            className={tabBtnClass(activeTab === 'ekle')}
          >
            Ekle & İçe Aktar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('disa-aktar')}
            className={tabBtnClass(activeTab === 'disa-aktar')}
          >
            İçe / Dışa Aktar
          </button>
        </div>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-2 pb-1">
          {onSaveDraft && (
            <button
              type="button"
              disabled={isPending}
              onClick={onSaveDraft}
              className="px-3 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-60 shrink-0"
              title="Taslağı Kaydet"
            >
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" /> : null}
              <span>💾 Taslağı Kaydet</span>
            </button>
          )}

          {onPublish && (
            <button
              type="button"
              disabled={isPending}
              onClick={onPublish}
              className="px-3.5 py-1 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white text-xs font-bold shadow-md hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-60 shrink-0"
              title={publishButtonText || 'Yayınla'}
            >
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : null}
              <span>🚀 {publishButtonText || 'Yayınla'}</span>
            </button>
          )}

          <div className="w-px h-4 bg-border mx-1" />

          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="px-2.5 py-1 rounded-lg bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-white border border-brand-primary/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
              title="Kelime Ara & Değiştir (Ctrl + F)"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Ara (Ctrl+F)</span>
            </button>
          )}


          <div className="w-px h-4 bg-border mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="p-1.5 rounded text-muted-foreground hover:bg-secondary disabled:opacity-50"
            title="Geri Al"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="p-1.5 rounded text-muted-foreground hover:bg-secondary disabled:opacity-50"
            title="İleri Al"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          {onToggleFullscreen && (
            <>
              <div className="w-px h-4 bg-border mx-1" />
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="p-1.5 rounded text-muted-foreground hover:bg-secondary"
                title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. RIBBON TOOLBAR GROUPS AREA */}
      <div className="px-5 py-3 bg-card flex items-center gap-0 flex-wrap ribbon-scroll min-h-[76px] relative z-50 overflow-visible">
        
        {/* ================= TAB 1: GİRİŞ ================= */}
        {activeTab === 'giris' && (
          <div className="flex items-center w-full flex-wrap gap-y-4">
            {/* Group 1: Temel Biçimlendirme */}
            <div className={groupDividerClass}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  className={btnClass(editor.isActive('bold'))}
                  title="Kalın"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  className={btnClass(editor.isActive('italic'))}
                  title="İtalik"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                  className={btnClass(editor.isActive('underline'))}
                  title="Altı Çizili"
                >
                  <UnderlineIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                  className={btnClass(editor.isActive('strike'))}
                  title="Üstü Çizili"
                >
                  <Strikethrough className="w-4 h-4" />
                </button>

                {/* Metin Rengi */}
                <div className="relative ml-1">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setShowTextColorPicker(!showTextColorPicker); }}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex flex-col items-center"
                    title="Metin Rengi"
                  >
                    <Palette className="w-4 h-4" />
                    <div 
                      className="w-4 h-0.5 mt-0.5 rounded-full" 
                      style={{ backgroundColor: editor.getAttributes('textStyle').color || '#000000' }} 
                    />
                  </button>
                  {showTextColorPicker && (
                    <div className="absolute top-full left-0 mt-1 z-50 bg-card border border-border rounded-xl shadow-xl p-2 w-40">
                      <div className="grid grid-cols-4 gap-1">
                        {TEXT_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              editor.chain().focus().setColor(color).run();
                              setShowTextColorPicker(false);
                            }}
                            className="w-6 h-6 rounded-md border border-border hover:scale-110 transition-transform"
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          editor.chain().focus().unsetColor().run();
                          setShowTextColorPicker(false);
                        }}
                        className="mt-2 w-full py-1 border-2 border-dashed border-gray-300 rounded-md flex items-center justify-center text-[10px] text-muted-foreground hover:bg-secondary transition-colors"
                        title="Rengi Kaldır"
                      >
                        Temizle
                      </button>
                    </div>
                  )}
                </div>

                {/* Vurgu Rengi */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setShowHighlightPicker(!showHighlightPicker); }}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex flex-col items-center"
                    title="Vurgu Rengi"
                  >
                    <Highlighter className="w-4 h-4" />
                    <div 
                      className="w-4 h-0.5 mt-0.5 rounded-full" 
                      style={{ backgroundColor: editor.isActive('highlight') ? editor.getAttributes('highlight').color : 'transparent' }} 
                    />
                  </button>
                  {showHighlightPicker && (
                    <div className="absolute top-full left-0 mt-1 z-50 bg-card border border-border rounded-xl shadow-xl p-2 w-32">
                      <div className="flex flex-col gap-1">
                        {HIGHLIGHT_COLORS.map((color) => (
                          <button
                            key={color.value}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              editor.chain().focus().toggleHighlight({ color: color.value }).run();
                              setShowHighlightPicker(false);
                            }}
                            className="w-full flex items-center gap-2 p-1 rounded hover:bg-secondary transition-colors"
                            title={color.name}
                          >
                            <span className="w-4 h-4 rounded-full border border-border" style={{ backgroundColor: color.value }} />
                            <span className="text-xs">{color.name}</span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          editor.chain().focus().unsetHighlight().run();
                          setShowHighlightPicker(false);
                        }}
                        className="mt-2 w-full py-1 border-2 border-dashed border-gray-300 rounded-md flex items-center justify-center text-[10px] text-muted-foreground hover:bg-secondary transition-colors"
                        title="Vurguyu Kaldır"
                      >
                        Temizle
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <span className={groupLabelClass}>Biçim</span>
            </div>

            {/* Group 2: Yazı Tipi & Başlıklar */}
            <div className={groupDividerClass}>
              <div className="flex items-center gap-2">
                <select
                  value={editor.getAttributes('textStyle').fontFamily || 'Calibri, sans-serif'}
                  onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()}
                  className="bg-secondary/50 border border-border text-sm rounded-md px-2 py-1.5 min-w-[140px] focus:outline-none focus:ring-1 focus:ring-[#8b2635]"
                >
                  {FONT_FAMILIES.map(font => (
                    <option key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                      {font.name}
                    </option>
                  ))}
                </select>

                <select
                  value={editor.getAttributes('textStyle').fontSize || '16px'}
                  onChange={(e) => {
                    if (e.target.value === '16px') {
                      // any gerekli: TipTap custom extension (unsetFontSize / setFontSize) komutları için
                      (editor.chain().focus() as any).unsetFontSize().run();
                    } else {
                      // any gerekli: TipTap custom extension (unsetFontSize / setFontSize) komutları için
                      (editor.chain().focus() as any).setFontSize(e.target.value).run();
                    }
                  }}
                  className="bg-secondary/50 border border-border text-sm rounded-md px-2 py-1.5 w-[70px] focus:outline-none focus:ring-1 focus:ring-[#8b2635]"
                  title="Yazı Boyutu"
                >
                  {FONT_SIZES.map(size => (
                    <option key={size.value} value={size.value}>{size.name}</option>
                  ))}
                </select>

                <div className="w-px h-5 bg-border/60 mx-1" />

                {/* Stiller & Başlık Seviyeleri Dropdown */}
                <select
                  value={
                    editor.isActive('heading', { level: 1 }) ? 'h1' :
                    editor.isActive('heading', { level: 2 }) ? 'h2' :
                    editor.isActive('heading', { level: 3 }) ? 'h3' :
                    editor.isActive('heading', { level: 4 }) ? 'h4' :
                    editor.isActive('heading', { level: 5 }) ? 'h5' :
                    editor.isActive('heading', { level: 6 }) ? 'h6' : 'p'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'p') {
                      applyHeadingToSelection(editor, undefined);
                    } else if (val.startsWith('h')) {
                      const level = parseInt(val.replace('h', ''), 10) as 1 | 2 | 3 | 4 | 5 | 6;
                      applyHeadingToSelection(editor, level);
                    }
                  }}
                  className="bg-secondary/50 border border-border text-sm font-medium rounded-md px-2 py-1.5 min-w-[155px] focus:outline-none focus:ring-1 focus:ring-[#8b2635]"
                  title="Stiller ve Başlık Seviyesi"
                >
                  <option value="p">¶ Normal Metin</option>
                  <option value="h1">H1 - Başlık 1 (Ana Başlık)</option>
                  <option value="h2">H2 - Başlık 2 (Bölüm)</option>
                  <option value="h3">H3 - Başlık 3 (Alt Bölüm)</option>
                  <option value="h4">H4 - Başlık 4 (Küçük Başlık)</option>
                  <option value="h5">H5 - Başlık 5 (Madde Başlığı)</option>
                  <option value="h6">H6 - Başlık 6 (Minik Başlık)</option>
                </select>

                <div className="w-px h-5 bg-border/60 mx-1" />

                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, undefined)}
                  className={btnClass(editor.isActive('paragraph'))}
                  title="Normal Metin (Paragraf)"
                >
                  <Type className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 1)}
                  className={btnClass(editor.isActive('heading', { level: 1 }))}
                  title="Başlık 1 (H1)"
                >
                  <Heading1 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 2)}
                  className={btnClass(editor.isActive('heading', { level: 2 }))}
                  title="Başlık 2 (H2)"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 3)}
                  className={btnClass(editor.isActive('heading', { level: 3 }))}
                  title="Başlık 3 (H3)"
                >
                  <Heading3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 4)}
                  className={btnClass(editor.isActive('heading', { level: 4 }))}
                  title="Başlık 4 (H4)"
                >
                  <Heading4 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 5)}
                  className={btnClass(editor.isActive('heading', { level: 5 }))}
                  title="Başlık 5 (H5)"
                >
                  <Heading5 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyHeadingToSelection(editor, 6)}
                  className={btnClass(editor.isActive('heading', { level: 6 }))}
                  title="Başlık 6 (H6)"
                >
                  <Heading6 className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-border/60 mx-1" />

                {/* Word Style Fold / Unfold All Headings */}
                <button
                  type="button"
                  onClick={() => {
                    // any gerekli: TipTap custom extension (toggleAllHeadingsCollapse) komutu için
                    (editor.commands as any).toggleAllHeadingsCollapse();
                    toast('Başlıkların katlanma durumu değiştirildi.', 'info');
                  }}
                  className="p-1.5 px-2 rounded-lg text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex items-center gap-1.5 border border-border/80"
                  title="Word Stili: Tüm Başlıkları Katla / Genişlet"
                >
                  <FoldVertical className="w-3.5 h-3.5 text-[#8b2635]" />
                  <span>Katla/Aç</span>
                </button>
              </div>
              <span className={groupLabelClass}>Yazı Tipi & Başlık Stilleri</span>
            </div>

            {/* Group 3: Hizalama & Liste */}
            <div className={groupDividerClass}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setTextAlign('left').run()}
                  className={btnClass(editor.isActive({ textAlign: 'left' }))}
                  title="Sola Hizala"
                >
                  <AlignLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setTextAlign('center').run()}
                  className={btnClass(editor.isActive({ textAlign: 'center' }))}
                  title="Ortala"
                >
                  <AlignCenter className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setTextAlign('right').run()}
                  className={btnClass(editor.isActive({ textAlign: 'right' }))}
                  title="Sağa Hizala"
                >
                  <AlignRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setTextAlign('justify').run()}
                  className={btnClass(editor.isActive({ textAlign: 'justify' }))}
                  title="İki Yana Yasla"
                >
                  <AlignJustify className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-border/60 mx-1" />

                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  className={btnClass(editor.isActive('bulletList'))}
                  title="Madde İşaretleri (- veya * yazıp boşluk)"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  className={btnClass(editor.isActive('orderedList'))}
                  title="Numaralandırma (1. yazıp boşluk)"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleTaskList().run()}
                  className={btnClass(editor.isActive('taskList'))}
                  title="Görev Listesi ([ ] yazıp boşluk)"
                >
                  <ListChecks className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-border/60 mx-1" />

                <button
                  type="button"
                  onClick={() => {
                    if (editor.isActive('taskList')) {
                      editor.chain().focus().sinkListItem('taskItem').run();
                    } else {
                      editor.chain().focus().sinkListItem('listItem').run();
                    }
                  }}
                  disabled={!editor.can().sinkListItem('listItem') && !editor.can().sinkListItem('taskItem')}
                  className="p-2 rounded-lg text-muted-foreground hover:bg-secondary disabled:opacity-50 transition-colors"
                  title="Girintiyi Artır (Tab)"
                >
                  <IndentIncrease className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editor.isActive('taskList')) {
                      editor.chain().focus().liftListItem('taskItem').run();
                    } else {
                      editor.chain().focus().liftListItem('listItem').run();
                    }
                  }}
                  disabled={!editor.can().liftListItem('listItem') && !editor.can().liftListItem('taskItem')}
                  className="p-2 rounded-lg text-muted-foreground hover:bg-secondary disabled:opacity-50 transition-colors"
                  title="Girintiyi Azalt (Shift+Tab)"
                >
                  <IndentDecrease className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-border/60 mx-1" />

                <button
                  type="button"
                  onClick={handleToggleQuote}
                  className={btnClass(editor.isActive('blockquote'))}
                  title="Alıntı"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setHorizontalRule().run()}
                  className={btnClass()}
                  title="Yatay Çizgi"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
              <span className={groupLabelClass}>Paragraf</span>
            </div>

            {/* Group 4: Pano */}
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1">
                {onToggleFormatPainter && (
                  <button
                    type="button"
                    onClick={onToggleFormatPainter}
                    className={`p-2 rounded-lg transition-all flex items-center justify-center ${
                      isFormatPainterActive
                        ? 'bg-amber-500 text-white shadow-md animate-pulse ring-2 ring-amber-400/50'
                        : 'text-amber-500 hover:bg-amber-500/10'
                    }`}
                    title="Biçim Boyacısı (Word Fırça - Metin biçimini kopyalayıp aktarır)"
                  >
                    <Paintbrush className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const content = editor.getText();
                    if (content) {
                      navigator.clipboard.writeText(content);
                      toast('Metin panoya kopyalandı.', 'success');
                    }
                  }}
                  className={btnClass()}
                  title="Kopyala"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
                  className={btnClass()}
                  title="Biçimlendirmeyi Temizle"
                >
                  <RemoveFormatting className="w-4 h-4" />
                </button>
              </div>
              <span className={groupLabelClass}>Pano</span>
            </div>
          </div>
        )}

        {/* ================= TAB 2: EKLE & İÇE AKTAR ================= */}
        {activeTab === 'ekle' && (
          <div className="flex items-center gap-4 w-full flex-wrap gap-y-4">
            
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed dark:from-emerald-700 dark:to-teal-700 dark:hover:from-emerald-600 dark:hover:to-teal-600"
            >
              {importing ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <FileUp className="w-4 h-4" />
              )}
              <span className="font-medium text-sm">Word / PDF Aktar</span>
            </button>

            <div className="w-px h-6 bg-border mx-2" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/50 transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
              Görsel
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowTableGrid(!showTableGrid); }}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium border rounded-lg transition-colors ${
                  editor.isActive('table')
                    ? 'text-primary bg-primary/10 border-primary/30 dark:bg-primary/20 font-semibold'
                    : 'text-gray-700 bg-gray-50 border-gray-200 hover:bg-gray-100 dark:bg-secondary dark:text-muted-foreground dark:border-border dark:hover:bg-secondary/80'
                }`}
              >
                <Table2 className="w-4 h-4" />
                Tablo {editor.isActive('table') ? '(Aktif)' : ''}
                <ChevronDown className="w-3 h-3" />
              </button>
              {showTableGrid && (
                <div className="absolute top-full left-0 mt-1 z-[100] bg-card border border-border rounded-xl shadow-2xl p-3 min-w-[240px]" onClick={(e) => e.stopPropagation()}>
                  <div className="text-xs font-semibold text-muted-foreground mb-2">Tablo Ekle veya Boyut Seç</div>
                  <TableGridSelector
                    onSelect={(rows, cols) => {
                      handleInsertTable(rows, cols);
                      setShowTableGrid(false);
                    }}
                    onClose={() => setShowTableGrid(false)}
                  />
                </div>
              )}
            </div>

            <div className="relative flex items-center">
              <button
                type="button"
                onClick={() => handleInsertCodeBlock()}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-l-lg hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:bg-zinc-700 transition-colors"
                title="Kod Bloğu Ekle / Kaldır"
              >
                <FileCode2 className="w-4 h-4" />
                Kod Bloğu
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowCodeLangMenu(!showCodeLangMenu); }}
                className="px-1.5 py-2 text-sm text-slate-700 bg-slate-100 border-y border-r border-slate-300 rounded-r-lg hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:bg-zinc-700 transition-colors"
                title="Dil Seç"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
              {showCodeLangMenu && (
                <div className="absolute top-full left-0 mt-1 z-[100] bg-card border border-border rounded-xl shadow-2xl p-2 min-w-[170px] max-h-[280px] overflow-y-auto">
                  <div className="flex flex-col gap-1">
                    {CODE_LANGUAGES.map((lang) => (
                      <button
                        key={lang.value}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInsertCodeBlock(lang.value);
                          setShowCodeLangMenu(false);
                        }}
                        className="text-left px-3 py-1.5 text-sm rounded hover:bg-secondary transition-colors"
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                editor.chain().focus().setMermaidDiagram().run();
              }}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-900/50 transition-colors"
            >
              <GitFork className="w-4 h-4" />
              Mermaid Şema
            </button>

            <button
              type="button"
              onClick={handleSetLink}
              className={btnClass(editor.isActive('link')) + " px-3 text-sm gap-2 border border-border bg-card hover:bg-secondary"}
            >
              <Link2 className="w-4 h-4" />
              <span className="font-medium">Bağlantı</span>
            </button>
            
          </div>
        )}

        {/* ================= TAB 3: İÇE / DIŞA AKTAR ================= */}
        {activeTab === 'disa-aktar' && (
          <div className="flex items-center gap-4 w-full flex-wrap gap-y-4">
            
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 border border-border transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {importing ? (
                <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span className="font-medium">Word/PDF Dosyası İçe Aktar</span>
            </button>

            <div className="w-px h-8 bg-border mx-2" />

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 dark:hover:bg-red-900/30 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <div className="w-4 h-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span className="font-medium">PDF Olarak İndir</span>
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              disabled={exporting}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-900/30 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <div className="w-4 h-4 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
              ) : (
                <FileType className="w-4 h-4" />
              )}
              <span className="font-medium">Word Olarak İndir</span>
            </button>
          </div>
        )}

        {/* FLOATING CORNER UPLOAD HUD INDICATOR */}
        {uploadingImageInfo && (
          <div className="fixed top-5 right-5 z-[9999] bg-slate-950/95 text-white border border-blue-500/50 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-2xl flex items-center gap-3 animate-in slide-in-from-top-5">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
              <span className="absolute font-mono text-[9px] font-bold text-white">
                %{uploadingImageInfo.progress}
              </span>
            </div>
            <div className="flex flex-col gap-1 min-w-[150px]">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="truncate max-w-[110px] text-slate-200">{uploadingImageInfo.fileName || 'Görsel'}</span>
                <span className="font-mono text-blue-400">%{uploadingImageInfo.progress}</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden border border-slate-700">
                <div
                  className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadingImageInfo.progress}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
