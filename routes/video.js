const express = require('express');
const { fal } = require('@fal-ai/client');
const router = express.Router();

// Configure fal client
fal.config({
  credentials: process.env.FAL_KEY
});

// Model mappings for fal.ai
const FAL_MODELS = {
  'minimax-video': 'fal-ai/minimax/hailuo-02/standard/text-to-video'
};

router.post('/generate', async (req, res) => {
  try {
    const { model, prompt, options = {} } = req.body;

    if (!model || !prompt) {
      return res.status(400).json({
        error: 'Model and prompt are required'
      });
    }

    const falModel = FAL_MODELS[model.toLowerCase()];
    if (!falModel) {
      return res.status(400).json({
        error: `Unsupported model: ${model}. Supported models: ${Object.keys(FAL_MODELS).join(', ')}`
      });
    }

    let result;

    switch (model.toLowerCase()) {
      case 'minimax-video':
        result = await generateWithMinimax(falModel, prompt, options);
        break;

      default:
        return res.status(400).json({
          error: `Model handler not implemented: ${model}. Only 'minimax-video' is supported.`
        });
    }

    res.status(200).json({
      success: true,
      model,
      result
    });

  } catch (error) {
    console.error('Video generation error:', error);
    res.status(500).json({
      error: 'Failed to generate video',
      message: error.message
    });
  }
});


// MiniMax Video
async function generateWithMinimax(modelId, prompt, options) {
  try {
    console.log(`Generating with MiniMax: ${prompt}`);

    const input = {
      prompt: prompt,
      ...(options.image_url && { image_url: options.image_url }),
      ...(options.aspectRatio && { aspect_ratio: options.aspectRatio }),
      ...(options.seed && { seed: options.seed })
    };

    const result = await fal.subscribe(modelId, {
      input: input,
      onQueueUpdate: (update) => {
        console.log('MiniMax queue update:', update);
      }
    });

    return {
      success: true,
      model: 'minimax-video',
      video_url: result.data.video?.url,
      prompt: prompt,
      requestId: result.requestId
    };

  } catch (error) {
    console.error('MiniMax generation error:', error);
    throw new Error(`MiniMax generation failed: ${error.message}`);
  }
}


module.exports = router;