import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { provisionAccount } from "@/lib/provisioning.server";

const markInvoicePaidSchema = z.object({
  orderId: z.string().min(1),
});

export const markInvoicePaid = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => markInvoicePaidSchema.parse(data))
  .handler(async ({ data }): Promise<{ success: boolean; error?: string }> => {
    try {
      const { supabaseAdmin } = await import(
        "@/integrations/supabase/client.server"
      );

      const order = await supabaseAdmin
        .from("orders")
        .select(
          "id, work_email, company_name, worker_emails, personalization, status",
        )
        .eq("id", data.orderId)
        .single();

      if (order.error || !order.data) {
        return { success: false, error: "Order not found" };
      }

      const orderData = order.data as {
        id: string;
        work_email: string;
        company_name: string;
        worker_emails: string | string[];
        personalization?: string | null;
        status: string;
      };

      if (orderData.status === "paid") {
        return { success: false, error: "Order is already marked as paid" };
      }

      await supabaseAdmin
        .from("orders")
        .update({
          status: "paid",
          payment_method: "invoice",
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.orderId);

      const workerEmails = Array.isArray(orderData.worker_emails)
        ? orderData.worker_emails
        : orderData.worker_emails.split(",").map((e: string) => e.trim());

      await provisionAccount({
        id: orderData.id,
        work_email: orderData.work_email,
        company_name: orderData.company_name,
        worker_emails: workerEmails,
        personalization: orderData.personalization,
      });

      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An error occurred";
      return { success: false, error: message };
    }
  });
