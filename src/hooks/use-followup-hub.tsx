import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';
import { apiUrl } from '@/lib/api';
import { dispatchFollowUp } from '@/lib/followUpEventBus';

/**
 * Specification:
 * 1. After user logs in, establish ONE SignalR connection
 * 2. Connect to /api/followUpQuestionHub with JWT in query string: ?access_token=<jwt>
 * 3. Listen for ReceiveFollowUpQuestion event
 * 4. When event arrives, dispatch to update UI
 * 5. User answers sent via HTTP POST (not SignalR)
 * 6. Backend pushes next question via already-open SignalR connection
 * 7. Maintain connection for entire session, auto-reconnect if drops
 */
export function useFollowUpHub(enabled: boolean, token: string | null) {
  const connRef = useRef<signalR.HubConnection | null>(null);
  const isInitiatingRef = useRef(false);

  useEffect(() => {
    if (!enabled || !token) {
      // Close connection if disabled or token removed
      if (connRef.current) {
        console.log('[SignalR] Closing connection (disabled or no token)');
        connRef.current.stop().catch(e => console.warn('[SignalR] Error stopping connection', e));
        connRef.current = null;
      }
      return;
    }

    // Avoid multiple simultaneous connection attempts
    if (isInitiatingRef.current) {
      console.log('[SignalR] Connection attempt already in progress');
      return;
    }

    // If connection already active with same token, don't reconnect
    if (connRef.current && connRef.current.state === signalR.HubConnectionState.Connected) {
      console.log('[SignalR] Connection already active, skipping reconnect');
      return;
    }

    isInitiatingRef.current = true;

    const establishConnection = async () => {
      try {
        // Close any existing connection first
        if (connRef.current) {
          try {
            await connRef.current.stop();
          } catch (e) {
            console.warn('[SignalR] Error closing existing connection', e);
          }
          connRef.current = null;
        }

        // Build the connection URL with JWT in query string
        const baseUrl = apiUrl('api/followUpQuestionHub');
        const urlWithToken = `${baseUrl}?access_token=${encodeURIComponent(token)}`;

        console.log('[SignalR] Establishing connection to', baseUrl);

        // Create the SignalR connection
        const connection = new signalR.HubConnectionBuilder()
          .withUrl(urlWithToken)
          .withAutomaticReconnect({
            nextRetryDelayInMilliseconds: () => {
              // Simple incremental backoff: 0, 1s, 2s, 5s, 10s, 30s
              return Math.min((connection as any)._reconnectAttempts * 1000 + 1000, 30000);
            }
          })
          .configureLogging(signalR.LogLevel.Information)
          .build();

        // Set up connection lifecycle handlers
        connection.onreconnecting(() => {
          console.log('[SignalR] Reconnecting...');
        });

        connection.onreconnected(() => {
          console.log('[SignalR] Reconnected successfully');
        });

        connection.onclose((error) => {
          console.log('[SignalR] Connection closed', error);
        });

        // CRITICAL: Register event handler BEFORE starting the connection
        connection.on('ReceiveFollowUpQuestion', (payload: any) => {
          console.log('[SignalR] Received ReceiveFollowUpQuestion', {
            biographyMilestoneId: payload?.biographyMilestoneId,
            hasQuestion: !!payload?.aiQuestion,
            questionLength: payload?.aiQuestion?.length || 0,
          });

          // Extract the question
          const aiQuestion = payload?.aiQuestion;

          if (!aiQuestion) {
            console.warn('[SignalR] Event received but no aiQuestion in payload', payload);
            return;
          }

          // Dispatch to event bus so TwinCourses can listen
          dispatchFollowUp({
            userId: payload?.userId || null,
            biographyMilestoneId: payload?.biographyMilestoneId || null,
            aiQuestion,
            raw: payload,
          });
        });

        // Start the connection
        console.log('[SignalR] Starting connection...');
        await connection.start();
        console.log('[SignalR] Connection started successfully, ID:', connection.connectionId);

        // Store reference only after successful connection
        connRef.current = connection;

      } catch (error: any) {
        console.error('[SignalR] Failed to establish connection', {
          message: error?.message,
          error: String(error),
        });
        connRef.current = null;

        // Schedule retry after a delay
        setTimeout(() => {
          if (isInitiatingRef.current) {
            console.log('[SignalR] Retrying connection...');
            isInitiatingRef.current = false;
            establishConnection();
          }
        }, 5000);
      } finally {
        isInitiatingRef.current = false;
      }
    };

    establishConnection();

    // Cleanup on unmount (don't stop connection - keep it for session)
    return () => {
      // Connection persists across component unmounts
    };
  }, [enabled, token]);

  // Stop connection on logout (when token becomes null)
  useEffect(() => {
    return () => {
      if (!token && connRef.current) {
        console.log('[SignalR] Stopping connection on logout');
        connRef.current.stop().catch(e => console.warn('[SignalR] Error on logout stop', e));
        connRef.current = null;
      }
    };
  }, [token]);
}
