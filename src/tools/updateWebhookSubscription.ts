import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";

const UpdateWebhookSubscriptionInputSchema = z.object({
  id: z.string().describe("Webhook subscription GID, e.g. gid://shopify/WebhookSubscription/123"),
  uri: z
    .string()
    .optional()
    .describe(
      "Destination: HTTPS URL, Google Pub/Sub (pubsub://{project}:{topic}) or Amazon EventBridge ARN"
    ),
  format: z.enum(["JSON", "XML"]).optional().describe("Payload format (default JSON)"),
  includeFields: z
    .array(z.string())
    .optional()
    .describe("Only include these top-level payload fields"),
  metafieldNamespaces: z
    .array(z.string())
    .optional()
    .describe("Metafield namespaces to include in the payload"),
  filter: z
    .string()
    .optional()
    .describe("Search-syntax filter, only matching events are delivered"),
});
type UpdateWebhookSubscriptionInput = z.infer<typeof UpdateWebhookSubscriptionInputSchema>;

let shopifyClient: GraphQLClient;

const updateWebhookSubscription = {
  name: "update-webhook-subscription",
  description: "Update destination, format, fields or filter of an existing webhook subscription",
  schema: UpdateWebhookSubscriptionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UpdateWebhookSubscriptionInput) => {
    try {
      const query = gql`
        #graphql

        mutation webhookSubscriptionUpdate(
          $id: ID!
          $webhookSubscription: WebhookSubscriptionInput!
        ) {
          webhookSubscriptionUpdate(id: $id, webhookSubscription: $webhookSubscription) {
            webhookSubscription {
              id
            topic
            uri
            format
            includeFields
            metafieldNamespaces
            filter
            createdAt
            updatedAt
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      const { id: _id, topic: _topic, ...webhookSubscription } = input as Record<string, unknown>;
      const data: any = await shopifyClient.request(query, {
        id: input.id,
        webhookSubscription,
      });

      checkUserErrors(data.webhookSubscriptionUpdate.userErrors, "update webhook subscription");

      return { webhookSubscription: data.webhookSubscriptionUpdate.webhookSubscription };
    } catch (error) {
      handleToolError("update webhook subscription", error);
    }
  },
};

export { updateWebhookSubscription };
