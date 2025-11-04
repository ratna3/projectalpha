import { test, expect } from '@playwright/test';

test.describe('Code Generation E2E Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('/');
  });

  test('should complete full code generation workflow', async ({ page }) => {
    // Step 1: User logs in
    await page.click('text=Login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Wait for dashboard
    await expect(page.locator('text=Dashboard')).toBeVisible();

    // Step 2: Create new project
    await page.click('text=New Project');
    await page.fill('input[name="name"]', 'My Test App');
    await page.fill('textarea[name="description"]', 'E2E test project');
    await page.click('button:has-text("Create")');

    // Wait for project creation
    await expect(page.locator('text=My Test App')).toBeVisible();

    // Step 3: Open chat interface
    await page.click('text=Chat with AI');

    // Step 4: Request code generation
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('Create a React button component with TypeScript');
    await chatInput.press('Enter');

    // Step 5: Wait for AI response
    await expect(page.locator('text=I can help you with that')).toBeVisible({
      timeout: 15000,
    });

    // Step 6: Verify code is generated
    await expect(page.locator('pre code')).toBeVisible();
    const codeContent = await page.locator('pre code').textContent();
    expect(codeContent).toContain('export');
    expect(codeContent).toContain('Button');

    // Step 7: Insert code into editor
    await page.click('button:has-text("Insert Code")');

    // Step 8: Verify code appears in editor
    await page.click('text=Editor');
    const editorContent = await page.locator('.monaco-editor').textContent();
    expect(editorContent).toContain('Button');

    // Step 9: Save the file
    await page.keyboard.press('Control+S');
    await expect(page.locator('text=Saved')).toBeVisible();

    // Step 10: Preview the component
    await page.click('text=Preview');
    await expect(page.frameLocator('iframe').locator('button')).toBeVisible({
      timeout: 10000,
    });

    // Step 11: Deploy the project
    await page.click('text=Deploy');
    await page.click('button:has-text("Deploy to Vercel")');

    // Wait for deployment confirmation
    await expect(page.locator('text=Deployment successful')).toBeVisible({
      timeout: 60000,
    });

    // Verify deployment URL
    const deploymentLink = page.locator('a[href*="vercel.app"]');
    await expect(deploymentLink).toBeVisible();
  });

  test('should handle chat errors gracefully', async ({ page }) => {
    // Setup: Mock API to return error
    await page.route('**/api/chat/message', (route) => {
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Service unavailable' }),
      });
    });

    await page.goto('/chat');

    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('Test message');
    await chatInput.press('Enter');

    // Verify error message appears
    await expect(page.locator('role=alert')).toContainText('error');

    // Verify retry button appears
    await expect(page.locator('button:has-text("Retry")')).toBeVisible();

    // Click retry
    await page.unroute('**/api/chat/message'); // Remove mock
    await page.click('button:has-text("Retry")');

    // Verify success after retry
    await expect(page.locator('text=I can help you with that')).toBeVisible();
  });

  test('should support multi-file generation', async ({ page }) => {
    await page.goto('/chat');

    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('Create a full React component with tests and styles');
    await chatInput.press('Enter');

    // Wait for response
    await expect(page.locator('text=Created')).toBeVisible({ timeout: 15000 });

    // Verify multiple code blocks
    const codeBlocks = page.locator('pre code');
    await expect(codeBlocks).toHaveCount(3); // Component, test, styles

    // Verify file tabs
    await expect(page.locator('text=Component.tsx')).toBeVisible();
    await expect(page.locator('text=Component.test.tsx')).toBeVisible();
    await expect(page.locator('text=Component.css')).toBeVisible();

    // Insert all files
    await page.click('button:has-text("Insert All")');

    // Verify in file tree
    await page.click('text=Files');
    await expect(page.locator('text=Component.tsx')).toBeVisible();
    await expect(page.locator('text=Component.test.tsx')).toBeVisible();
    await expect(page.locator('text=Component.css')).toBeVisible();
  });

  test('should handle code improvements', async ({ page }) => {
    await page.goto('/editor');

    // Enter some basic code
    await page.click('.monaco-editor');
    await page.keyboard.type('function test() { var x = 1; }');

    // Request improvement
    await page.click('text=Improve Code');

    // Wait for AI suggestions
    await expect(page.locator('text=Suggested improvements')).toBeVisible();

    // Apply improvement
    await page.click('button:has-text("Apply")');

    // Verify code is improved
    const improvedCode = await page.locator('.monaco-editor').textContent();
    expect(improvedCode).toContain('const');
    expect(improvedCode).not.toContain('var');
  });

  test('should support real-time collaboration', async ({ page, context }) => {
    // Open first window
    await page.goto('/editor');

    // Share project
    await page.click('text=Share');
    await page.click('button:has-text("Create Share Link")');

    // Copy share link
    const shareLink = await page.locator('input[value*="share"]').inputValue();

    // Open second window
    const page2 = await context.newPage();
    await page2.goto(shareLink);

    // Type in first window
    await page.click('.monaco-editor');
    await page.keyboard.type('console.log("Hello");');

    // Verify appears in second window
    await expect(page2.locator('.monaco-editor')).toContainText('Hello', {
      timeout: 5000,
    });

    // Type in second window
    await page2.click('.monaco-editor');
    await page2.keyboard.press('End');
    await page2.keyboard.press('Enter');
    await page2.keyboard.type('console.log("World");');

    // Verify appears in first window
    await expect(page.locator('.monaco-editor')).toContainText('World', {
      timeout: 5000,
    });
  });

  test('should handle offline mode gracefully', async ({ page, context }) => {
    await page.goto('/editor');

    // Go offline
    await context.setOffline(true);

    // Try to save
    await page.keyboard.press('Control+S');

    // Verify offline message
    await expect(page.locator('text=Offline')).toBeVisible();
    await expect(page.locator('text=Changes will sync when online')).toBeVisible();

    // Make changes
    await page.click('.monaco-editor');
    await page.keyboard.type('const test = 1;');

    // Go back online
    await context.setOffline(false);

    // Verify auto-sync
    await expect(page.locator('text=Synced')).toBeVisible({ timeout: 5000 });
  });

  test('should support keyboard shortcuts', async ({ page }) => {
    await page.goto('/editor');

    // Create new file with Ctrl+N
    await page.keyboard.press('Control+N');
    await expect(page.locator('input[placeholder*="filename"]')).toBeVisible();

    // Save with Ctrl+S
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+S');
    await expect(page.locator('text=Saved')).toBeVisible();

    // Search with Ctrl+F
    await page.keyboard.press('Control+F');
    await expect(page.locator('input[placeholder*="Find"]')).toBeVisible();

    // Format code with Shift+Alt+F
    await page.keyboard.press('Shift+Alt+F');
    await expect(page.locator('text=Formatted')).toBeVisible();

    // Toggle sidebar with Ctrl+B
    const sidebar = page.locator('aside');
    await page.keyboard.press('Control+B');
    await expect(sidebar).toBeHidden();
    await page.keyboard.press('Control+B');
    await expect(sidebar).toBeVisible();
  });

  test('should persist state across page reloads', async ({ page }) => {
    await page.goto('/editor');

    // Create a file
    await page.click('.monaco-editor');
    await page.keyboard.type('const persist = true;');

    // Reload page
    await page.reload();

    // Verify content persists
    await expect(page.locator('.monaco-editor')).toContainText('persist');
  });

  test('should handle large code files', async ({ page }) => {
    await page.goto('/editor');

    // Generate large file (1000 lines)
    const largeCode = Array.from(
      { length: 1000 },
      (_, i) => `const line${i} = ${i};`
    ).join('\n');

    await page.click('.monaco-editor');
    await page.evaluate((code) => {
      const editor = (window as unknown as { editor: { setValue: (value: string) => void } }).editor;
      editor.setValue(code);
    }, largeCode);

    // Verify editor is still responsive
    await page.keyboard.press('Control+End');
    await expect(page.locator('.monaco-editor')).toContainText('line999');

    // Save large file
    await page.keyboard.press('Control+S');
    await expect(page.locator('text=Saved')).toBeVisible({ timeout: 10000 });
  });
});
