/**
 * AI Service Test Script
 * Run this to test the Gemini AI integration
 * 
 * Usage: npx tsx scripts/test-ai.ts
 */

import { config } from '../src/config';
import { GeminiService } from '../src/services/ai/gemini.service';
import { GenerationType } from '../src/types/ai.types';

async function testAIService() {
  console.log('🧪 Testing AI Service...\n');

  try {
    // Initialize Gemini service
    console.log('1️⃣ Initializing Gemini service...');
    const gemini = new GeminiService(
      config.ai.geminiApiKey,
      config.ai.model
    );
    console.log('✅ Gemini service initialized\n');

    // Test 1: Basic generation
    console.log('2️⃣ Testing basic text generation...');
    const response = await gemini.generate({
      prompt: 'Say "Hello from MinimeAI!" if you can read this.',
    });
    console.log('Response:', response.content);
    console.log('Provider:', response.provider);
    console.log('Model:', response.model);
    if (response.usage) {
      console.log('Tokens used:', response.usage.totalTokens);
    }
    console.log('✅ Basic generation test passed\n');

    // Test 2: Code generation
    console.log('3️⃣ Testing code generation...');
    const codeResponse = await gemini.generateCode({
      type: GenerationType.COMPONENT,
      description: 'Create a simple React button component with TypeScript that accepts onClick and children props. Use TailwindCSS for styling with a blue background and white text.',
    });

    console.log('Generated files:');
    codeResponse.files.forEach((file) => {
      console.log(`  - ${file.path} (${file.language})`);
      console.log(`    ${file.description || 'No description'}`);
      console.log(`    Content preview: ${file.content.substring(0, 100)}...`);
    });

    if (codeResponse.dependencies) {
      console.log('Dependencies:', codeResponse.dependencies);
    }
    
    if (codeResponse.instructions) {
      console.log('Instructions:', codeResponse.instructions.length, 'steps');
    }
    
    console.log('✅ Code generation test passed\n');

    // Test 3: Chat interaction
    console.log('4️⃣ Testing chat functionality...');
    const chatResponse = await gemini.chat(
      'What are the key principles of React component design?'
    );
    console.log('Chat response preview:', chatResponse.content.substring(0, 200) + '...');
    console.log('✅ Chat test passed\n');

    console.log('🎉 All tests passed! AI service is working correctly.\n');
    console.log('📊 Summary:');
    console.log('  - Basic generation: ✅');
    console.log('  - Code generation: ✅');
    console.log('  - Chat interaction: ✅');

  } catch (error) {
    console.error('❌ Test failed:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Stack trace:', error.stack);
    }
    process.exit(1);
  }
}

// Run tests
testAIService()
  .then(() => {
    console.log('\n✨ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed with error:', error);
    process.exit(1);
  });
