import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { prompt, size, count = 1, image } = await request.json();

    // 验证必需参数
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required and must be a string' },
        { status: 400 }
      );
    }

    // 提取请求头并转发
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);

    // 初始化客户端
    const config = new Config();
    const client = new ImageGenerationClient(config, customHeaders);

    // 构建请求参数
    const generateParams: any = {
      prompt,
      size: size || '2K',
    };

    // 可选参数
    if (image) {
      generateParams.image = image;
    }

    if (count > 1) {
      // 批量生成
      const requests = Array(count).fill(null).map(() => ({
        prompt,
        size: size || '2K',
        ...(image ? { image } : {})
      }));

      const responses = await client.batchGenerate(requests);
      const results = responses.map((response, i) => {
        const helper = client.getResponseHelper(response);
        if (helper.success && helper.imageUrls.length > 0) {
          return { success: true, imageUrl: helper.imageUrls[0], index: i };
        } else {
          return { success: false, error: helper.errorMessages, index: i };
        }
      });

      return NextResponse.json({ results });
    } else {
      // 单张生成
      const response = await client.generate(generateParams);
      const helper = client.getResponseHelper(response);

      if (helper.success && helper.imageUrls.length > 0) {
        return NextResponse.json({
          success: true,
          imageUrl: helper.imageUrls[0],
        });
      } else {
        return NextResponse.json(
          { error: helper.errorMessages.join(', ') },
          { status: 500 }
        );
      }
    }
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
