export const logger = ({
  message,
  context,
}: {
  message: string;
  context?: unknown;
}) => {
  // Silence logs in test environment unless explicitly needed
  const isTest = process.env.NODE_ENV === 'test';
  
  return {
    info: () => !isTest && console.log(message, context),
    error: () => {
      if (!isTest) {
        console.error(message, context);
      }
    },
    warn: () => !isTest && console.warn(message, context),
  };
};
