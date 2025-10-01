const { chromium, firefox, webkit } = require('playwright');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');

if (isMainThread) {
  // Main thread - Playwright worker coordinator
  class PlaywrightCoordinator {
    constructor() {
      this.browsers = new Map();
      this.contexts = new Map();
      this.pages = new Map();
      this.tasks = [];
      this.isProcessing = false;
      this.maxConcurrentSessions = 3;
      this.initialize();
    }

    async initialize() {
      console.log('Initializing Playwright coordinator...');
      
      // Initialize browsers
      try {
        const chrome = await chromium.launch({
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
          ]
        });

        const firefox = await firefox.launch({
          headless: true
        });

        this.browsers.set('chrome', chrome);
        this.browsers.set('firefox', firefox);

        console.log('Playwright browsers initialized');
        
        // Start processing tasks
        this.processTasks();
        
      } catch (error) {
        console.error('Failed to initialize Playwright:', error);
        setTimeout(() => this.initialize(), 5000);
      }
    }

    async createWhatsAppSession(botId, phoneNumber) {
      try {
        const browser = this.browsers.get('chrome');
        const context = await browser.newContext({
          viewport: { width: 1280, height: 720 },
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        });

        const page = await context.newPage();
        
        // Store session data
        this.contexts.set(botId, context);
        this.pages.set(botId, page);

        console.log(`WhatsApp session created for bot ${botId}`);
        
        return {
          success: true,
          botId,
          sessionId: `session_${botId}_${Date.now()}`
        };
      } catch (error) {
        console.error(`Failed to create WhatsApp session for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async closeWhatsAppSession(botId) {
      try {
        const context = this.contexts.get(botId);
        const page = this.pages.get(botId);

        if (page) {
          await page.close();
          this.pages.delete(botId);
        }

        if (context) {
          await context.close();
          this.contexts.delete(botId);
        }

        console.log(`WhatsApp session closed for bot ${botId}`);
        
        return {
          success: true,
          botId
        };
      } catch (error) {
        console.error(`Failed to close WhatsApp session for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async scanQRCode(botId) {
      try {
        const page = this.pages.get(botId);
        if (!page) {
          throw new Error('No active session found');
        }

        // Navigate to WhatsApp Web
        await page.goto('https://web.whatsapp.com');
        
        // Wait for QR code
        await page.waitForSelector('canvas[aria-label="Scan me!"]', { timeout: 30000 });
        
        // Capture QR code
        const qrCode = await page.locator('canvas[aria-label="Scan me!"]').screenshot();
        
        console.log(`QR code captured for bot ${botId}`);
        
        return {
          success: true,
          botId,
          qrCode: qrCode.toString('base64'),
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Failed to scan QR code for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async waitForWhatsAppLogin(botId, timeout = 60000) {
      try {
        const page = this.pages.get(botId);
        if (!page) {
          throw new Error('No active session found');
        }

        // Wait for login
        await page.waitForSelector('div[role="application"]', { timeout });
        
        // Get user info
        const userInfo = await page.evaluate(() => {
          const profileElement = document.querySelector('[data-testid="menu"]');
          return {
            loggedIn: true,
            timestamp: new Date().toISOString()
          };
        });

        console.log(`WhatsApp login successful for bot ${botId}`);
        
        return {
          success: true,
          botId,
          userInfo,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        console.error(`WhatsApp login failed for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async sendMessage(botId, phoneNumber, message) {
      try {
        const page = this.pages.get(botId);
        if (!page) {
          throw new Error('No active session found');
        }

        // Search for contact
        const searchBox = await page.locator('[data-testid="chat-list-search"]');
        await searchBox.fill(phoneNumber);
        await page.waitForTimeout(1000);

        // Click on contact
        const contact = await page.locator(`[title="${phoneNumber}"]`).first();
        await contact.click();
        await page.waitForTimeout(1000);

        // Type message
        const messageBox = await page.locator('[data-testid="chat-input"]');
        await messageBox.fill(message);

        // Send message
        const sendButton = await page.locator('[data-testid="send-btn"]');
        await sendButton.click();

        console.log(`Message sent to ${phoneNumber} from bot ${botId}`);
        
        return {
          success: true,
          botId,
          phoneNumber,
          message,
          messageId: `msg_${Date.now()}`,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Failed to send message from bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async getMessages(botId, limit = 50) {
      try {
        const page = this.pages.get(botId);
        if (!page) {
          throw new Error('No active session found');
        }

        // Get messages from current chat
        const messages = await page.evaluate(() => {
          const messageElements = document.querySelectorAll('[data-testid="msg-container"]');
          const messages = [];

          messageElements.forEach((element, index) => {
            if (index >= limit) return;

            const textElement = element.querySelector('[data-testid="msg-text"]');
            const timeElement = element.querySelector('[data-testid="msg-time"]');
            
            messages.push({
              id: `msg_${Date.now()}_${index}`,
              text: textElement ? textElement.textContent : '',
              timestamp: timeElement ? timeElement.textContent : '',
              direction: element.closest('[data-testid="msg-out"]') ? 'outgoing' : 'incoming'
            });
          });

          return messages.reverse();
        });

        console.log(`Retrieved ${messages.length} messages for bot ${botId}`);
        
        return {
          success: true,
          botId,
          messages,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Failed to get messages for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    async takeScreenshot(botId) {
      try {
        const page = this.pages.get(botId);
        if (!page) {
          throw new Error('No active session found');
        }

        const screenshot = await page.screenshot();
        
        console.log(`Screenshot taken for bot ${botId}`);
        
        return {
          success: true,
          botId,
          screenshot: screenshot.toString('base64'),
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Failed to take screenshot for bot ${botId}:`, error);
        return {
          success: false,
          error: error.message
        };
      }
    }

    addTask(task) {
      this.tasks.push({
        ...task,
        taskId: `pw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: Date.now()
      });
      
      if (!this.isProcessing) {
        this.processTasks();
      }
      
      return task.taskId;
    }

    async processTasks() {
      if (this.isProcessing || this.tasks.length === 0) return;
      
      this.isProcessing = true;
      
      while (this.tasks.length > 0) {
        const task = this.tasks.shift();
        
        try {
          let result;
          
          switch (task.type) {
            case 'create-session':
              result = await this.createWhatsAppSession(task.botId, task.phoneNumber);
              break;
            case 'close-session':
              result = await this.closeWhatsAppSession(task.botId);
              break;
            case 'scan-qr':
              result = await this.scanQRCode(task.botId);
              break;
            case 'wait-for-login':
              result = await this.waitForWhatsAppLogin(task.botId, task.timeout);
              break;
            case 'send-message':
              result = await this.sendMessage(task.botId, task.phoneNumber, task.message);
              break;
            case 'get-messages':
              result = await this.getMessages(task.botId, task.limit);
              break;
            case 'take-screenshot':
              result = await this.takeScreenshot(task.botId);
              break;
            default:
              throw new Error(`Unknown task type: ${task.type}`);
          }
          
          if (parentPort) {
            parentPort.postMessage({
              type: 'task-completed',
              taskId: task.taskId,
              result,
              taskType: task.type
            });
          }
        } catch (error) {
          console.error(`Task failed: ${task.type}`, error);
          
          if (parentPort) {
            parentPort.postMessage({
              type: 'task-failed',
              taskId: task.taskId,
              error: error.message,
              taskType: task.type
            });
          }
        }
      }
      
      this.isProcessing = false;
    }

    async getStatus() {
      return {
        activeSessions: this.contexts.size,
        pendingTasks: this.tasks.length,
        isProcessing: this.isProcessing,
        browsers: Array.from(this.browsers.keys()),
        timestamp: new Date().toISOString()
      };
    }
  }

  // Start the coordinator
  const coordinator = new PlaywrightCoordinator();

  // Handle messages from parent process
  if (parentPort) {
    parentPort.on('message', async (message) => {
      try {
        switch (message.type) {
          case 'add-task':
            const taskId = coordinator.addTask(message.task);
            parentPort.postMessage({
              type: 'task-queued',
              taskId
            });
            break;

          case 'get-status':
            const status = await coordinator.getStatus();
            parentPort.postMessage({
              type: 'status',
              status
            });
            break;

          default:
            console.log('Unknown message from parent:', message);
        }
      } catch (error) {
        console.error('Error handling parent message:', error);
      }
    });
  }

  console.log('Playwright coordinator started');

} else {
  // Worker thread (not used in this implementation, but kept for structure)
  console.log('Playwright worker started');
  
  parentPort.on('message', async (message) => {
    try {
      // Handle worker-specific tasks if needed
      parentPort.postMessage({
        type: 'worker-response',
        data: { received: true }
      });
    } catch (error) {
      parentPort.postMessage({
        type: 'worker-error',
        error: error.message
      });
    }
  });
}