import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

const GetWebhookSubscriptionsInputSchema = z.object({
  first: z
    .number()
    .min(1)
    .max(250)
    .default(50)
    .optional()
    .describe("Number of subscriptions to return (default 50, max 250)"),
  after: z.string().optional().describe("Cursor for pagination"),
  topics: z
    .array(z.string())
    .optional()
    .describe("Filter by topics, e.g. [\"ORDERS_CREATE\"]"),
  uri: z.string().optional().describe("Filter by destination URI"),
});
type GetWebhookSubscriptionsInput = z.infer<typeof GetWebhookSubscriptionsInputSchema>;

let shopifyClient: GraphQLClient;

const getWebhookSubscriptions = {
  name: "get-webhook-subscriptions",
  description:
    "List webhook subscriptions of this app (Shopify only returns subscriptions owned by the calling app)",
  schema: GetWebhookSubscriptionsInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetWebhookSubscriptionsInput) => {
    try {
      const query = gql`
        #graphql

        query GetWebhookSubscriptions(
          $first: Int!
          $after: String
          $topics: [WebhookSubscriptionTopic!]
          $uri: String
        ) {
          webhookSubscriptions(first: $first, after: $after, topics: $topics, uri: $uri) {
            edges {
              node {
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
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      `;

      const data: any = await shopifyClient.request(query, {
        first: input.first ?? 50,
        after: input.after,
        topics: input.topics,
        uri: input.uri,
      });
      const webhookSubscriptions = edgesToNodes(data.webhookSubscriptions);

      return {
        webhookSubscriptionsCount: webhookSubscriptions.length,
        webhookSubscriptions,
        pageInfo: data.webhookSubscriptions.pageInfo,
      };
    } catch (error) {
      handleToolError("fetch webhook subscriptions", error);
    }
  },
};

export { getWebhookSubscriptions };
