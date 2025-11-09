'use client'

import { createClient } from "@/utils/supabase/client";
import { User } from "@supabase/supabase-js";
import React, { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Trash2, Plus, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Item = {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

type Invoice = {
  id?: string;
  companyName: string;
  invoiceID: string;
  clientName: string;
  clientEmail: string;
  createdAt: string;
  dueDate: string;
  status: string;
  items: Item[];
  subtotal: number;
  tax: number;
  total: number;
  paidAmount: number;
  balance: number;
};

type CreateInvoiceProps = {
  onInvoiceCreated?: () => void;
};

export default function CreateInvoice({ onInvoiceCreated }: CreateInvoiceProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [userData, setUserData] = useState<User | null>(null);
  const [createdDate, setCreatedDate] = useState<Date>(new Date());
  const [dueDate, setDueDate] = useState<Date | undefined>();

  const [formData, setFormData] = useState({
    companyName: '',
    invoiceID: '',
    clientName: '',
    clientEmail: '',
    status: 'draft',
    items: [] as Item[],
    tax: 0,
    paidAmount: 0,
  });

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        console.error("Error fetching user:", error.message);
      } else if (data?.user) {
        setUserData(data.user);
      }
    };
    fetchCurrentUser();
  }, []);

  // Calculate totals
  const calculateTotals = (items: Item[], tax: number, paidAmount: number) => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const total = subtotal + tax;
    const balance = total - paidAmount;
    return { subtotal, total, balance };
  };

  const { subtotal, total, balance } = calculateTotals(
    formData.items,
    formData.tax,
    formData.paidAmount
  );

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Item management
  const addItem = () => {
    const newItem: Item = {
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
    toast.success("Item removed");
  };

  const updateItem = (itemId: string, field: keyof Item, value: any) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id === itemId) {
          const updatedItem = { ...item, [field]: value };
          
          // Recalculate amount when quantity or rate changes
          if (field === "quantity" || field === "rate") {
            updatedItem.amount = updatedItem.quantity  * updatedItem.rate;
          }
          
          return updatedItem;
        }
        return item;
      }),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.companyName || !formData.clientName) {
      toast.error('Please fill in company and client names');
      return;
    }

    if (formData.items.length === 0) {
      toast.error('Please add at least one item to the invoice');
      return;
    }

    // Validate items
    for (const item of formData.items) {
      if (!item.description || item.quantity <= 0 || item.rate <= 0) {
        toast.error('Please fill in all item details correctly');
        return;
      }
    }

    // Validate email if provided
    if (formData.clientEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.clientEmail)) {
        toast.error("Please enter a valid email address");
        return;
      }
    }

    try {
      setIsLoading(true);
      const supabase = createClient();

      const { error } = await supabase.from("invoice").insert([
        {
          companyName: formData.companyName,
          invoiceID: formData.invoiceID,
          clientName: formData.clientName,
          clientEmail: formData.clientEmail,
          createdAt: format(createdDate, 'yyyy-MM-dd'),
          dueDate: dueDate ? format(dueDate, 'yyyy-MM-dd') : null,
          status: formData.status,
          items: formData.items,
          subtotal: subtotal,
          tax: formData.tax,
          total: total,
          paidAmount: formData.paidAmount,
          balance: balance,
          user_id: userData?.id,
        },
      ]);

      if (error) {
        toast.error(`Error: ${error.message}`);
        console.error("Error creating invoice:", error.message);
      } else {
        toast.success('Invoice created successfully!');
        
        if (onInvoiceCreated) {
          onInvoiceCreated();
        }
        
        // Reset form
        setTimeout(() => {
          setFormData({
            companyName: '',
            invoiceID: '',
            clientName: '',
            clientEmail: '',
            status: 'draft',
            items: [],
            tax: 0,
            paidAmount: 0,
          });
          setCreatedDate(new Date());
          setDueDate(undefined);
          setIsDialogOpen(false);
        }, 1000);
      }
    } catch (err) {
      console.error("Unexpected error:", err);
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button size="lg">
          <Plus className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Invoice</DialogTitle>
          <DialogDescription>
            Fill in the details below to generate your invoice
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
           {/*  Company and Client Info  */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">
                Company Name <span className="text-destructive"> </span>
              </Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(e) => handleInputChange("companyName", e.target.value)}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientName">
                Client Name <span className="text-destructive"> </span>
              </Label>
              <Input
                id="clientName"
                value={formData.clientName}
                onChange={(e) => handleInputChange("clientName", e.target.value)}
                placeholder="Enter client name"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="invoiceID">Invoice ID</Label>
              <Input
                id="invoiceID"
                value={formData.invoiceID}
                onChange={(e) => handleInputChange("invoiceID", e.target.value)}
                placeholder="INV-001"
              />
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
          </div>

           {/*  Dates and Status  */}
          <div className="grid grid-cols-1 gap-4 md:grid md:grid-cols-3">
            <div className="space-y-2">
              <Label>Created Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !createdDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-1 h-4 w-4" />
                    {createdDate ? format(createdDate, "PP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={createdDate}
                    onSelect={(date) => date && setCreatedDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dueDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PP") : "Pick a date"}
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

           {/*  Items Section  */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label className="text-base font-semibold">
                Invoice Items <span className="text-destructive"> </span>
              </Label>
              <Button type="button" onClick={addItem} size="sm" variant="outline">
                <Plus className="mr-1 h-4 w-4" /> Add Item
              </Button>
            </div>

            {formData.items.length === 0 ? (
              <div className="border-2 border-dashed rounded-lg p-8 text-center text-muted-foreground">
                <Plus className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="font-medium">No items added yet</p>
                <p className="text-sm mt-1">Click Add Item to get started</p>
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

           {/*  Financial Summary  */}
          <div className="space-y-3 border-t pt-4">
            <div className="grid grid-cols-2 gap-4">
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
                  onChange={(e) =>
                    handleInputChange("paidAmount", Number(e.target.value))
                  }
                  placeholder="0"
                />
              </div>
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
                <span
                  className={cn(
                    "font-bold",
                    balance > 0 ? "text-red-600" : "text-green-600"
                  )}
                >
                  {balance.toLocaleString("en-UG", {
                    style: "currency",
                    currency: "UGX",
                  })}
                </span>
              </div>
            </div>
          </div>

           {/*  Form Actions  */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Invoice
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}