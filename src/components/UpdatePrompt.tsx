import { Alert, Box, Button, CloseButton, HStack } from '@chakra-ui/react';
import { useRegisterSW } from 'virtual:pwa-register/react';

import { warmFontCache } from '../utils/offline-fonts';

/**
 * Registers the service worker and tells the user when the app is ready to use
 * offline, and when a new version is waiting.
 *
 * Updates wait for the user to click Reload instead of applying on their own:
 * a reload that lands while an edit is still waiting on its auto-save debounce
 * would drop that edit. Clicking the button blurs the field, and leaving a
 * field is what flushes a pending edit.
 *
 * Floats like `SaveErrorBanner`, one step higher so the two never overlap.
 */
export const UpdatePrompt = () => {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: () => warmFontCache(),
  });

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <Box
      position="fixed"
      bottom={24}
      left="50%"
      transform="translateX(-50%)"
      zIndex="toast"
      maxWidth="32rem"
      width="calc(100% - 2rem)"
    >
      <Alert.Root status="info" alignItems="center" shadow="lg">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            {needRefresh
              ? 'A new version is available'
              : 'Ready to work offline'}
          </Alert.Title>
          {!needRefresh && (
            <Alert.Description>
              Resume Builder now works without a connection.
            </Alert.Description>
          )}
        </Alert.Content>
        <HStack gap={1}>
          {needRefresh && (
            <Button size="sm" onClick={() => updateServiceWorker(true)}>
              Reload
            </Button>
          )}
          <CloseButton
            size="sm"
            variant="ghost"
            aria-label="Dismiss"
            onClick={close}
          />
        </HStack>
      </Alert.Root>
    </Box>
  );
};
