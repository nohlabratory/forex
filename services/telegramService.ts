// Constants provided by user
const DEFAULT_BOT_TOKEN = '8281571896:AAFl_IKOysjZ7ETOYz1wnzKifO9vCcJXLz4';
const DEFAULT_CHAT_ID = '-1003581349098';

const BASE_URL = `https://api.telegram.org/bot${DEFAULT_BOT_TOKEN}`;

/**
 * Creates a new Forum Topic in the Supergroup
 * Returns topic_id
 */
export const createForumTopic = async (name: string, iconColor: number = 7322096): Promise<number | null> => {
  try {
    const response = await fetch(`${BASE_URL}/createForumTopic`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: DEFAULT_CHAT_ID,
        name: name,
        icon_color: iconColor, 
      }),
    });

    const data = await response.json();
    if (data.ok) {
      return data.result.message_thread_id;
    } else {
      console.error('Telegram Error (createForumTopic):', data.description);
      return null;
    }
  } catch (error) {
    console.error('Network Error:', error);
    return null;
  }
};

/**
 * Sends a text message. Returns the message_id if successful.
 */
export const sendMessage = async (text: string, threadId?: number): Promise<number | null> => {
  try {
    const body: any = {
      chat_id: DEFAULT_CHAT_ID,
      text: text,
      parse_mode: 'Markdown',
    };

    if (threadId) {
      body.message_thread_id = threadId;
    }

    const response = await fetch(`${BASE_URL}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (data.ok) {
        return data.result.message_id;
    }
    return null;
  } catch (error) {
    console.error('Network Error:', error);
    return null;
  }
};

/**
 * Deletes a message.
 */
export const deleteMessage = async (messageId: number): Promise<boolean> => {
    try {
      const body: any = {
        chat_id: DEFAULT_CHAT_ID,
        message_id: messageId
      };
  
      const response = await fetch(`${BASE_URL}/deleteMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
  
      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Network Error:', error);
      return false;
    }
  };

/**
 * Sends a photo. Returns message_id if successful.
 */
export const sendPhoto = async (
  file: File, 
  caption: string, 
  threadId?: number
): Promise<number | null> => {
  try {
    const formData = new FormData();
    formData.append('chat_id', DEFAULT_CHAT_ID);
    formData.append('photo', file);
    formData.append('caption', caption);
    formData.append('parse_mode', 'Markdown');
    
    if (threadId) {
      formData.append('message_thread_id', threadId.toString());
    }

    const response = await fetch(`${BASE_URL}/sendPhoto`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (!data.ok) {
        console.error("Telegram sendPhoto error", data);
        return null;
    }
    return data.result.message_id;
  } catch (error) {
    console.error('Network Error:', error);
    return null;
  }
};

/**
 * Sends multiple photos (Album).
 */
export const sendMediaGroup = async (
  files: File[],
  caption: string,
  threadId?: number
): Promise<number | null> => {
  try {
    const formData = new FormData();
    formData.append('chat_id', DEFAULT_CHAT_ID);
    if (threadId) {
      formData.append('message_thread_id', threadId.toString());
    }

    const mediaArray = files.map((file, index) => ({
      type: 'photo',
      media: `attach://file${index}`,
      parse_mode: 'Markdown',
      // Only the first item in the group should have the caption
      caption: index === 0 ? caption : '' 
    }));

    formData.append('media', JSON.stringify(mediaArray));

    files.forEach((file, index) => {
      formData.append(`file${index}`, file);
    });

    const response = await fetch(`${BASE_URL}/sendMediaGroup`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (data.ok && data.result && data.result.length > 0) {
      // Returns array of messages, we just need one ID to track presence
      return data.result[0].message_id;
    }
    console.error('Telegram sendMediaGroup error:', data);
    return null;
  } catch (error) {
    console.error('Network Error:', error);
    return null;
  }
};
