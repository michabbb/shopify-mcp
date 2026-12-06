import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";

const CreateWebhookSubscriptionInputSchema = z.object({
  topic: z
    .string()
    .describe("WebhookSubscriptionTopic enum value, e.g. ORDERS_CREATE, PRODUCTS_UPDATE"),
  uri: z
    .string()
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
type CreateWebhookSubscriptionInput = z.infer<typeof CreateWebhookSubscriptionInputSchema>;

let shopifyClient: GraphQLClient;

const createWebhookSubscription = {
  name: "create-webhook-subscription",
  description:
    "Create a webhook subscription for a topic, delivered to an HTTPS URL, Pub/Sub or EventBridge",
  schema: CreateWebhookSubscriptionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreateWebhookSubscriptionInput) => {
    try {
      const query = gql`
        #graphql

        mutation webhookSubscriptionCreate(
          $topic: WebhookSubscriptionTopic!
          $webhookSubscription: WebhookSubscriptionInput!
        ) {
          webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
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
        topic: input.topic,
        webhookSubscription,
      });

      checkUserErrors(data.webhookSubscriptionCreate.userErrors, "create webhook subscription");

      return { webhookSubscription: data.webhookSubscriptionCreate.webhookSubscription };
    } catch (error) {
      handleToolError("create webhook subscription", error);
    }
  },
};

export { createWebhookSubscription };
