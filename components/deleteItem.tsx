"use client"

import React, { useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trash2Icon, LoaderIcon } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

// Import or define the full Invoice type to match parent
type Invoice = {
  id?: string;
  companyName: string;
  invoiceID: string;
  clientName: string;
  clientEmail: string;
  createdAt: string;
  dueDate: string;
  status: string;
  items: any[];
  subtotal: number;
  tax: number;
  total: number;
  paidAmount: number;
  balance: number;
};

interface InvoiceDeleteProps {
  invoice: Invoice;
  onDelete?: () => void; // Optional callback for parent refresh
}

export default function InvoiceDelete({ invoice, onDelete }: InvoiceDeleteProps) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!invoice.id) {
      toast.error("Invoice ID is missing");
      return;
    }

    setIsDeleting(true);

    try {
      const supabase = createClient(); // Remove 'await' - it's not async
      const { error } = await supabase
        .from("invoice")
        .delete()
        .eq("id", invoice.id);

      if (error) {
        toast.error(`Failed to delete invoice: ${error.message}`);
        return;
      }

      toast.success("Invoice deleted successfully");
      setOpen(false);
      
      // Call the callback if provided to refresh parent
      if (onDelete) {
        onDelete();
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2Icon className="mr-1 h-4 w-4" /> Delete
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Invoice</DialogTitle>
          <DialogDescription>
            This action cannot be undone. The invoice will be permanently deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this invoice?
          </p>

          <div className="rounded-lg border p-4 bg-muted/30 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Invoice ID:</span>
              <span className="font-mono">{invoice.invoiceID}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Client:</span>
              <span>{invoice.clientName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Email:</span>
              <span className="truncate ml-2">{invoice.clientEmail}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Amount:</span>
              <span className="font-semibold">
                {invoice.total.toLocaleString("en-UG", {
                  style: "currency",
                  currency: "UGX",
                })}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Due Date:</span>
              <span>
                {invoice.dueDate
                  ? new Date(invoice.dueDate).toLocaleDateString()
                  : "Not set"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Confirm Delete"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}