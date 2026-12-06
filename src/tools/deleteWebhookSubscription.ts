import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";

const DeleteWebhookSubscriptionInputSchema = z.object({
  id: z.string().describe("Webhook subscription GID, e.g. gid://shopify/WebhookSubscription/123"),
});
type DeleteWebhookSubscriptionInput = z.infer<typeof DeleteWebhookSubscriptionInputSchema>;

let shopifyClient: GraphQLClient;

const deleteWebhookSubscription = {
  name: "delete-webhook-subscription",
  description: "Delete a webhook subscription by ID",
  schema: DeleteWebhookSubscriptionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: DeleteWebhookSubscriptionInput) => {
    try {
      const query = gql`
        #graphql

        mutation webhookSubscriptionDelete($id: ID!) {
          webhookSubscriptionDelete(id: $id) {
            deletedWebhookSubscriptionId
            userErrors {
              field
              message
            }
          }
        }
      `;

      const data: any = await shopifyClient.request(query, { id: input.id });

      checkUserErrors(data.webhookSubscriptionDelete.userErrors, "delete webhook subscription");

      return {
        deletedWebhookSubscriptionId: data.webhookSubscriptionDelete.deletedWebhookSubscriptionId,
      };
    } catch (error) {
      handleToolError("delete webhook subscription", error);
    }
  },
};

export { deleteWebhookSubscription };
