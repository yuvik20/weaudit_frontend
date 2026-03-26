import CryptoJS from 'crypto-js';

const SECRET_KEY = import.meta.env.VITE_CRYPTO_KEY;

export const setEncryptedStorage = (key: string, data: object): void => {
  try {
    const jsonString = JSON.stringify(data);
    const encryptedData = CryptoJS.AES.encrypt(jsonString, SECRET_KEY).toString();
    localStorage.setItem(key, encryptedData);
  } catch (error) {
    console.error("Could not save to secure storage", error);
  }
};

/**
 * Retrieves and decrypts data from localStorage with improved error handling.
 * @param key The key of the data to retrieve.
 * @returns The decrypted data as an object, or null if not found or on error.
 */
export const getEncryptedStorage = (key: string): object | null => {
  try {
    const encryptedData = localStorage.getItem(key);
    if (!encryptedData) {
      return null;
    }

    const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
    const decryptedJson = bytes.toString(CryptoJS.enc.Utf8);

    // If decryption fails, the result can be an empty string.
    if (!decryptedJson) {
      console.error("Decryption resulted in an empty string. This might be due to an incorrect secret key or corrupted data.");
      localStorage.removeItem(key); // Clean up the bad data
      return null;
    }

    return JSON.parse(decryptedJson);
  } catch (error) {
    console.error("Could not read from secure storage. The data might be corrupted.", error);
    localStorage.removeItem(key); // Clean up the bad data
    return null;
  }
};
