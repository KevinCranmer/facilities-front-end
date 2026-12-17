import { Amplify } from "aws-amplify";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { sessionStorage } from "aws-amplify/utils";

let configuration: Promise<void> | undefined;

export function configureCognito() {
  if (!configuration) {
    configuration = fetch("/api/auth/config", { cache: "no-store" })
      .then(async (response) => {
        const values = (await response.json()) as {
          userPoolId?: string;
          userPoolClientId?: string;
        };
        if (!response.ok || !values.userPoolId || !values.userPoolClientId) {
          throw new Error("Owner sign-in is not configured for this environment.");
        }

        Amplify.configure({
          Auth: {
            Cognito: {
              userPoolId: values.userPoolId,
              userPoolClientId: values.userPoolClientId,
              loginWith: { email: true },
              signUpVerificationMethod: "code",
              userAttributes: { email: { required: true } },
              passwordFormat: {
                minLength: 12,
                requireLowercase: true,
                requireNumbers: true,
                requireSpecialCharacters: true,
                requireUppercase: true,
              },
            },
          },
        });
        cognitoUserPoolsTokenProvider.setKeyValueStorage(sessionStorage);
      })
      .catch((error: unknown) => {
        configuration = undefined;
        throw error;
      });
  }
  return configuration;
}
