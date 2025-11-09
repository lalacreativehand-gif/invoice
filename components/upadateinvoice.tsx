"use client"
import { createClient } from "@/utils/supabase/client";
import React, { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Loader2, Plus, Trash2, Calendar as CalendarIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// Define the Invoice type (should match your parent component)
type InvoiceItem = {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
};

type Invoice = {
  id?: string;
  companyName: string;
  invoiceID: string;
  clientName: string;
  clientEmail: string;
  createdAt: string;
  dueDate: string;
  status: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  paidAmount: number;
  balance: number;
};

// Define the props interface
interface UpdateInvoiceProps {
  invoice: Invoice;
  onUpdate?: () => void;
}

export default function UpdateInvoice({ invoice, onUpdate }: UpdateInvoiceProps) {
  const [open, setOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [dueDate, setDueDate] = useState<Date | undefined>(
    invoice.dueDate ? new Date(invoice.dueDate) : undefined
  );
  
  // Form state - initialize with current invoice data
  const [formData, setFormData] = useState({
    companyName: invoice.companyName,
    clientName: invoice.clientName,
    clientEmail: invoice.clientEmail,
    status: invoice.status,
    paidAmount: invoice.paidAmount,
    tax: invoice.tax,
    items: invoice.items || [],
  });

  // Calculate totals
  const calculateTotals = (items: InvoiceItem[], tax: number) => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const total = subtotal + tax;
    return { subtotal, total };
  };

  const { subtotal, total } = calculateTotals(formData.items, formData.tax);
  const balance = total - formData.paidAmount;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Item management functions
  const addItem = () => {
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: "",
      quantity: 1,
      rate: 0,
      amount: 0,
    };
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const removeItem = (itemId: string) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId),
    }));
  };

  const updateItem = (itemId: string, field: keyof InvoiceItem, value: any) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id === itemId) {
          const updatedItem = { ...item, [field]: value };
          
          // Recalculate amount when quantity or rate changes
          if (field === "quantity" || field === "rate") {
            updatedItem.amount = updatedItem.quantity * updatedItem.rate;
          }
          
          return updatedItem;
        }
        return item;
      }),
    }));
  };

  const handleUpdate = async () => {
    if (!invoice.id) {
      toast.error("Invoice ID is missing");
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.clientEmail)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Validate items
    if (formData.items.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    for (const item of formData.items) {
      if (!item.description || item.quantity <= 0 || item.rate <= 0) {
        toast.error("Please fill in all item details correctly");
        return;
      }
    }

    setIsUpdating(true);

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("invoice")
        .update({
          companyName: formData.companyName,
          clientName: formData.clientName,
          clientEmail: formData.clientEmail,
          dueDate: dueDate ? format(dueDate, "yyyy-MM-dd") : null,
          status: formData.status,
          paidAmount: formData.paidAmount,
          items: formData.items,
          subtotal: subtotal,
          tax: formData.tax,
          total: total,
          balance: balance,
        })
        .eq("id", invoice.id);

      if (error) {
        toast.error(`Failed to update invoice: ${error.message}`);
        return;
      }

      toast.success("Invoice updated successfully");
      setOpen(false);

      // Call the callback to refresh parent
      if (onUpdate) {
        onUpdate();
      }
    } catch (error: any) {
      toast.error("An unexpected error occurred");
      console.error("Update error:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Edit className="mr-1 h-4 w-4" /> Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update Invoice</DialogTitle>
          <DialogDescription>
            Edit the invoice details below. Invoice ID: {invoice.invoiceID}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Company and Client Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(e) => handleInputChange("companyName", e.target.value)}
                placeholder="Enter company name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                value={formData.clientName}
                onChange={(e) => handleInputChange("clientName", e.target.value)}
                placeholder="Enter client name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="clientEmail">Client Email</Label>
            <Input
              id="clientEmail"
              type="email"
              value={formData.clientEmail}
              onChange={(e) => handleInputChange("clientEmail", e.target.value)}
              placeholder="client@example.com"
            />
          </div>

          {/* Due Date with Calendar */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dueDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={setDueDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Items Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label className="text-base font-semibold">Invoice Items</Label>
              <Button type="button" onClick={addItem} size="sm" variant="outline">
                <Plus className="mr-1 h-4 w-4" /> Add Item
              </Button>
            </div>

            {formData.items.length === 0 ? (
              <div className="border rounded-lg p-8 text-center text-muted-foreground">
                No items added. Click Add Item to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div
                    key={item.id}
                    className="border rounded-lg p-4 space-y-3 bg-muted/30"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-medium text-muted-foreground">
                        Item {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          updateItem(item.id, "description", e.target.value)
                        }
                        placeholder="Item description"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, "quantity", Number(e.target.value))
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Rate (UGX)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={item.rate}
                          onChange={(e) =>
                            updateItem(item.id, "rate", Number(e.target.value))
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Amount (UGX)</Label>
                        <Input
                          type="number"
                          value={item.amount}
                          readOnly
                          className="bg-muted"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Financial Summary */}
          <div className="space-y-3 border-t pt-4">
            <div className="space-y-2">
              <Label htmlFor="tax">Tax (UGX)</Label>
              <Input
                id="tax"
                type="number"
                value={formData.tax}
                onChange={(e) => handleInputChange("tax", Number(e.target.value))}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paidAmount">Paid Amount (UGX)</Label>
              <Input
                id="paidAmount"
                type="number"
                value={formData.paidAmount}
                onChange={(e) => handleInputChange("paidAmount", Number(e.target.value))}
                placeholder="0"
              />
            </div>

            <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-muted-foreground">Subtotal:</span>
                <span className="font-semibold">
                  {subtotal.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium text-muted-foreground">Tax:</span>
                <span className="font-semibold">
                  {formData.tax.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-base border-t pt-2">
                <span className="font-semibold">Total:</span>
                <span className="font-bold">
                  {total.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium text-muted-foreground">Paid:</span>
                <span className="font-semibold">
                  {formData.paidAmount.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-base border-t pt-2">
                <span className="font-semibold">Balance:</span>
                <span className={cn("font-bold", balance > 0 ? "text-red-600" : "text-green-600")}>
                  {balance.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4 border-t pt-4">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button onClick={handleUpdate} disabled={isUpdating}>
            {isUpdating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}