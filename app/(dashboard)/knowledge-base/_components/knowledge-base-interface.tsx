'use client';

/**
 * Knowledge Base Interface Component
 *
 * Comprehensive UI for managing knowledge base documents.
 * Supports file upload, URL import, and manual text entry.
 */

import { useState, useCallback, useRef } from 'react';
import {
  FileText,
  Upload,
  Link,
  Plus,
  Search,
  Trash2,
  RefreshCw,
  ChevronDown,
  File,
  Globe,
  Type,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  BookOpen,
  Database,
  Brain,
  AlertCircle,
  MoreVertical,
  Eye,
  Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ShimmeringText } from '@/components/ui/shimmering-text';

// ============================================================================
// Types
// ============================================================================

interface Document {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  category: string | null;
  tags: string[];
  fileSize: number | null;
  totalChunks?: number;
  _count?: { chunks: number };
  createdAt: Date;
  processedAt: Date | null;
  errorMessage?: string | null;
}

interface Stats {
  totalDocuments: number;
  processedDocuments: number;
  totalChunks: number;
  pendingJobs: number;
  embeddedSummaries: number;
  totalSummaries: number;
}

interface KnowledgeBaseInterfaceProps {
  initialDocuments: Document[];
  categories: string[];
  stats: Stats;
}

// ============================================================================
// Status Badge Component
// ============================================================================

function StatusBadge({ status }: { status: string }) {
  const config = {
    PENDING: { icon: Clock, className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    PROCESSING: { icon: Loader2, className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    COMPLETED: { icon: CheckCircle2, className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    FAILED: { icon: XCircle, className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  }[status] || { icon: Clock, className: 'bg-gray-100 text-gray-700' };

  const Icon = config.icon;

  return (
    <Badge variant="secondary" className={cn('gap-1', config.className)}>
      <Icon className={cn('h-3 w-3', status === 'PROCESSING' && 'animate-spin')} />
      {status === 'PROCESSING' ? (
        <ShimmeringText text="Processing..." className="text-xs" duration={1.5} />
      ) : (
        status.charAt(0) + status.slice(1).toLowerCase()
      )}
    </Badge>
  );
}

// ============================================================================
// Type Icon Component
// ============================================================================

function TypeIcon({ type }: { type: string }) {
  const Icon = {
    PDF: FileText,
    TXT: File,
    MARKDOWN: FileText,
    DOCX: FileText,
    HTML: Globe,
    URL: Link,
    MANUAL: Type,
  }[type] || File;

  return <Icon className="h-4 w-4" />;
}

// ============================================================================
// Document Card Component
// ============================================================================

function DocumentCard({
  doc,
  onDelete,
  onReprocess,
  onView,
}: {
  doc: Document;
  onDelete: (id: string) => void;
  onReprocess: (id: string) => void;
  onView: (doc: Document) => void;
}) {
  const chunks = doc._count?.chunks || doc.totalChunks || 0;

  return (
    <Card className="group">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <TypeIcon type={doc.type} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-medium truncate">{doc.title}</h3>
                {doc.description && (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {doc.description}
                  </p>
                )}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onView(doc)}>
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </DropdownMenuItem>
                  {doc.status === 'FAILED' && (
                    <DropdownMenuItem onClick={() => onReprocess(doc.id)}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reprocess
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={() => onDelete(doc.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Meta info */}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <StatusBadge status={doc.status} />

              {doc.category && (
                <Badge variant="outline" className="gap-1">
                  <Tag className="h-3 w-3" />
                  {doc.category}
                </Badge>
              )}

              {chunks > 0 && (
                <span className="text-xs text-muted-foreground">
                  {chunks} chunks
                </span>
              )}

              <span className="text-xs text-muted-foreground">
                {format(new Date(doc.createdAt), 'MMM d, yyyy')}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Stats Cards Component
// ============================================================================

function StatsCards({ stats }: { stats: Stats }) {
  const summaryProgress = stats.totalSummaries > 0
    ? (stats.embeddedSummaries / stats.totalSummaries) * 100
    : 0;
  const docProgress = stats.totalDocuments > 0
    ? (stats.processedDocuments / stats.totalDocuments) * 100
    : 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Documents</CardTitle>
          <BookOpen className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalDocuments}</div>
          <Progress value={docProgress} className="mt-2 h-1" />
          <p className="text-xs text-muted-foreground mt-1">
            {stats.processedDocuments} processed
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Chunks Indexed</CardTitle>
          <Database className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalChunks}</div>
          <p className="text-xs text-muted-foreground mt-2">
            Vector embeddings stored
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Summaries</CardTitle>
          <Brain className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.embeddedSummaries}/{stats.totalSummaries}</div>
          <Progress value={summaryProgress} className="mt-2 h-1" />
          <p className="text-xs text-muted-foreground mt-1">
            Consultation summaries indexed
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Pending Jobs</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.pendingJobs}</div>
          <p className="text-xs text-muted-foreground mt-2">
            Awaiting processing
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Add Document Dialog
// ============================================================================

function AddDocumentDialog({
  open,
  onOpenChange,
  categories,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: string[];
  onSuccess: () => void;
}) {
  const [activeTab, setActiveTab] = useState('file');
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [tags, setTags] = useState('');

  // Tab-specific states
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [textContent, setTextContent] = useState('');

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('');
    setNewCategory('');
    setTags('');
    setFile(null);
    setUrl('');
    setTextContent('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleSubmit = async () => {
    const finalCategory = newCategory || category;
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);

    setIsLoading(true);

    try {
      if (activeTab === 'file' && file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title || file.name);
        if (description) formData.append('description', description);
        if (finalCategory) formData.append('category', finalCategory);
        if (tagList.length) formData.append('tags', tagList.join(','));

        const response = await fetch('/api/knowledge-base', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Upload failed');
        }
      } else if (activeTab === 'url') {
        const response = await fetch('/api/knowledge-base', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'url',
            url,
            title: title || undefined,
            description: description || undefined,
            category: finalCategory || undefined,
            tags: tagList.length ? tagList : undefined,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Import failed');
        }
      } else if (activeTab === 'text') {
        if (!title || !textContent) {
          throw new Error('Title and content are required');
        }

        const response = await fetch('/api/knowledge-base', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'text',
            title,
            content: textContent,
            description: description || undefined,
            category: finalCategory || undefined,
            tags: tagList.length ? tagList : undefined,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Create failed');
        }
      }

      toast.success('Document added successfully');
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add document');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Document</DialogTitle>
          <DialogDescription>
            Add a document to your knowledge base for AI-enhanced queries.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="file" className="gap-2">
              <Upload className="h-4 w-4" />
              Upload File
            </TabsTrigger>
            <TabsTrigger value="url" className="gap-2">
              <Link className="h-4 w-4" />
              Import URL
            </TabsTrigger>
            <TabsTrigger value="text" className="gap-2">
              <Type className="h-4 w-4" />
              Enter Text
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 space-y-4">
            {/* Tab Content */}
            <TabsContent value="file" className="space-y-4 mt-0">
              <div>
                <Label>File</Label>
                <div className="mt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.html,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-24 border-dashed"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {file ? (
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        <span className="truncate max-w-[200px]">{file.name}</span>
                        <span className="text-muted-foreground">
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                    ) : (
                      <div className="text-center">
                        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          Click to upload (PDF, TXT, MD, DOCX, HTML)
                        </span>
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="url" className="space-y-4 mt-0">
              <div>
                <Label htmlFor="url">URL</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com/document"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Import content from a webpage
                </p>
              </div>
            </TabsContent>

            <TabsContent value="text" className="space-y-4 mt-0">
              <div>
                <Label htmlFor="textContent">Content</Label>
                <Textarea
                  id="textContent"
                  placeholder="Enter or paste your text content..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="min-h-[150px]"
                />
              </div>
            </TabsContent>

            {/* Common Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Document title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select or enter new" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                    <SelectItem value="__new__">+ New category</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {category === '__new__' && (
              <div>
                <Label htmlFor="newCategory">New Category Name</Label>
                <Input
                  id="newCategory"
                  placeholder="e.g., Clinical Guidelines"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
              </div>
            )}

            <div>
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                placeholder="Brief description of the document"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="tags">Tags (optional)</Label>
              <Input
                id="tags"
                placeholder="anxiety, depression, treatment (comma-separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                <ShimmeringText text="Adding..." className="text-sm" duration={1.5} />
              </>
            ) : (
              'Add Document'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Document Detail Dialog
// ============================================================================

function DocumentDetailDialog({
  doc,
  onClose,
}: {
  doc: Document | null;
  onClose: () => void;
}) {
  if (!doc) return null;

  return (
    <Dialog open={!!doc} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TypeIcon type={doc.type} />
            {doc.title}
          </DialogTitle>
          <DialogDescription>
            Added {format(new Date(doc.createdAt), 'MMMM d, yyyy')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <StatusBadge status={doc.status} />
            {doc.category && (
              <Badge variant="outline">{doc.category}</Badge>
            )}
            {doc.tags?.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>

          {doc.description && (
            <div>
              <Label className="text-xs text-muted-foreground">Description</Label>
              <p className="text-sm">{doc.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Type</Label>
              <p className="text-sm">{doc.type}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Chunks</Label>
              <p className="text-sm">{doc._count?.chunks || doc.totalChunks || 0}</p>
            </div>
            {doc.fileSize && (
              <div>
                <Label className="text-xs text-muted-foreground">Size</Label>
                <p className="text-sm">{(doc.fileSize / 1024).toFixed(1)} KB</p>
              </div>
            )}
            {doc.processedAt && (
              <div>
                <Label className="text-xs text-muted-foreground">Processed</Label>
                <p className="text-sm">{format(new Date(doc.processedAt), 'MMM d, h:mm a')}</p>
              </div>
            )}
          </div>

          {doc.status === 'FAILED' && doc.errorMessage && (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <div className="flex items-center gap-2 font-medium mb-1">
                <AlertCircle className="h-4 w-4" />
                Processing Error
              </div>
              {doc.errorMessage}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function KnowledgeBaseInterface({
  initialDocuments,
  categories: initialCategories,
  stats: initialStats,
}: KnowledgeBaseInterfaceProps) {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [categories, setCategories] = useState(initialCategories);
  const [stats, setStats] = useState(initialStats);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);

  // Refresh data
  const refreshData = useCallback(async () => {
    try {
      const response = await fetch('/api/knowledge-base');
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents);
      }

      const statsResponse = await fetch('/api/knowledge-base/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }

      const catResponse = await fetch('/api/knowledge-base?categories=true');
      if (catResponse.ok) {
        const catData = await catResponse.json();
        setCategories(catData.categories);
      }
    } catch (error) {
      console.error('Refresh error:', error);
    }
  }, []);

  // Delete document - open confirmation dialog
  const handleDelete = (id: string) => {
    setDocumentToDelete(id);
    setDeleteDialogOpen(true);
  };

  // Confirm delete document
  const confirmDelete = async () => {
    if (!documentToDelete) return;

    try {
      const response = await fetch(`/api/knowledge-base/${documentToDelete}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== documentToDelete));
        toast.success('Document deleted');
        refreshData();
      } else {
        throw new Error('Delete failed');
      }
    } catch {
      toast.error('Failed to delete document');
    } finally {
      setDeleteDialogOpen(false);
      setDocumentToDelete(null);
    }
  };

  // Reprocess document
  const handleReprocess = async (id: string) => {
    try {
      const response = await fetch(`/api/knowledge-base/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reprocess' }),
      });

      if (response.ok) {
        toast.success('Document queued for reprocessing');
        refreshData();
      } else {
        throw new Error('Reprocess failed');
      }
    } catch {
      toast.error('Failed to reprocess document');
    }
  };

  // Process all pending
  const handleProcessAll = async () => {
    setIsProcessing(true);
    try {
      // First queue all unembedded content
      await fetch('/api/knowledge-base/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'queue-all' }),
      });

      // Then process jobs
      const response = await fetch('/api/knowledge-base/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 50 }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`Processed ${data.processed} items`);
        refreshData();
      }
    } catch (err) {
      toast.error('Processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter documents
  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = searchQuery === '' ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || doc.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Stats */}
      <StatsCards stats={stats} />

      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="PROCESSING">Processing</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          onClick={handleProcessAll}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              <ShimmeringText text="Processing..." className="text-sm" duration={1.5} />
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Process All
            </>
          )}
        </Button>

        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Document
        </Button>
      </div>

      {/* Documents List */}
      {filteredDocuments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No documents found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || selectedCategory !== 'all' || selectedStatus !== 'all'
                ? 'Try adjusting your filters'
                : 'Add documents to enhance your AI assistant with clinical guidelines, research papers, and protocols.'}
            </p>
            {!searchQuery && selectedCategory === 'all' && selectedStatus === 'all' && (
              <Button onClick={() => setAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Document
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              onDelete={handleDelete}
              onReprocess={handleReprocess}
              onView={setSelectedDoc}
            />
          ))}
        </div>
      )}

      {/* Add Document Dialog */}
      <AddDocumentDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        categories={categories}
        onSuccess={refreshData}
      />

      {/* Document Detail Dialog */}
      <DocumentDetailDialog
        doc={selectedDoc}
        onClose={() => setSelectedDoc(null)}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
              All associated chunks and embeddings will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDocumentToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
