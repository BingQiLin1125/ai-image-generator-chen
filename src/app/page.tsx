'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Download, Sparkles, Image as ImageIcon, History, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  size: string;
  createdAt: Date;
}

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('2K');
  const [count, setCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      toast.error('请输入描述文字');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, size, count: count.toString() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '生成失败');
      }

      if (data.results) {
        // 批量生成
        const newImages: GeneratedImage[] = data.results
          .filter((r: any) => r.success)
          .map((r: any, index: number) => ({
            id: (Date.now() + index).toString(),
            url: r.imageUrl,
            prompt,
            size,
            createdAt: new Date(),
          }));

        if (newImages.length > 0) {
          setCurrentImage(newImages[0]);
          setHistory(prev => [...newImages, ...prev]);
          toast.success(`成功生成 ${newImages.length} 张图片`);
        }
      } else if (data.success) {
        // 单张生成
        const newImage: GeneratedImage = {
          id: Date.now().toString(),
          url: data.imageUrl,
          prompt,
          size,
          createdAt: new Date(),
        };
        setCurrentImage(newImage);
        setHistory(prev => [newImage, ...prev]);
        toast.success('图片生成成功');
      }
    } catch (error) {
      console.error('Generate error:', error);
      toast.error(error instanceof Error ? error.message : '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  }, [prompt, size, count]);

  const handleDownload = useCallback(async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.click();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('下载成功');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('下载失败');
    }
  }, []);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory(prev => prev.filter(img => img.id !== id));
    if (currentImage?.id === id) {
      setCurrentImage(null);
    }
    toast.success('已删除记录');
  }, [currentImage]);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    setCurrentImage(null);
    toast.success('历史记录已清空');
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                AI 图片生成工具站
              </h1>
            </div>
            <Badge variant="outline" className="hidden sm:flex">
              海报 / 头像生成
            </Badge>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 左侧：生成控制面板 */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  图片生成
                </CardTitle>
                <CardDescription>
                  输入描述，AI 为你生成精美图片
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">描述文字</label>
                  <Textarea
                    placeholder="例如：一只可爱的橘猫在阳光下打盹，高清摄影风格..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">图片尺寸</label>
                    <Select value={size} onValueChange={setSize}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2K">2K (2048×1080)</SelectItem>
                        <SelectItem value="4K">4K (3840×2160)</SelectItem>
                        <SelectItem value="1024x1024">方形 1:1</SelectItem>
                        <SelectItem value="1536x1024">横向 3:2</SelectItem>
                        <SelectItem value="1024x1536">纵向 2:3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">生成数量</label>
                    <Select value={count.toString()} onValueChange={(v) => setCount(parseInt(v))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 张</SelectItem>
                        <SelectItem value="2">2 张</SelectItem>
                        <SelectItem value="4">4 张</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={loading || !prompt.trim()}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      生成中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      开始生成
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* 使用提示 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">使用提示</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>✨ 描述越详细，生成效果越好</p>
                <p>🎨 可以指定风格：动漫、摄影、油画等</p>
                <p>📐 1:1 比例适合头像，16:9 适合海报</p>
                <p>💡 批量生成可以一次获得多个选择</p>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：结果展示 */}
          <div className="space-y-6">
            <Tabs defaultValue="preview" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="preview">预览</TabsTrigger>
                <TabsTrigger value="history">
                  历史 ({history.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="preview" className="space-y-4">
                {currentImage ? (
                  <Card>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">生成结果</CardTitle>
                          <CardDescription className="mt-1 line-clamp-2">
                            {currentImage.prompt}
                          </CardDescription>
                        </div>
                        <Badge variant="secondary">{currentImage.size}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                        <img
                          src={currentImage.url}
                          alt={currentImage.prompt}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <Button
                        onClick={() =>
                          handleDownload(
                            currentImage.url,
                            `ai-generated-${Date.now()}.png`
                          )
                        }
                        className="w-full"
                        variant="outline"
                      >
                        <Download className="mr-2 h-4 w-4" />
                        下载图片
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="flex min-h-[400px] flex-col items-center justify-center text-center">
                      <ImageIcon className="h-16 w-16 text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">
                        在左侧输入描述，点击生成按钮开始创作
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="history" className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    共 {history.length} 条历史记录
                  </p>
                  {history.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearHistory}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      清空
                    </Button>
                  )}
                </div>

                {history.length === 0 ? (
                  <Card>
                    <CardContent className="flex min-h-[300px] flex-col items-center justify-center text-center">
                      <History className="h-16 w-16 text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">
                        还没有生成历史记录
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {history.map((item) => (
                      <Card key={item.id} className="overflow-hidden">
                        <div className="relative aspect-square overflow-hidden bg-muted">
                          <img
                            src={item.url}
                            alt={item.prompt}
                            className="h-full w-full object-cover cursor-pointer hover:scale-105 transition-transform"
                            onClick={() => setCurrentImage(item)}
                          />
                        </div>
                        <CardContent className="p-3">
                          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                            {item.prompt}
                          </p>
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="text-xs">
                              {item.size}
                            </Badge>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0"
                                onClick={() =>
                                  handleDownload(
                                    item.url,
                                    `ai-generated-${item.id}.png`
                                  )
                                }
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0"
                                onClick={() => handleDeleteHistory(item.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
