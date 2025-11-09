"use client"
import { createClient } from "@/utils/supabase/client";
import React, { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { AlertCircle, DatabaseZap,} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Skeleton } from "./ui/skeleton";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "./ui/empty";
import { Checkbox } from "./ui/checkbox";
import CreateInvoice from "./createInvoice";
import InvoiceDelete from "./deleteItem";
import UpdateInvoice from "./upadateinvoice";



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


export default function TableInvoice() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loadingInvoice, setLoadingInvoice] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Function to fetch invoices
  const fetchInvoices = async () => {
    try {
      setLoadingInvoice(true);
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError || !userData?.user) {
        setErrorMsg(userError?.message || "User not found");
        setLoadingInvoice(false);
        return;
      }

      const userId = userData.user.id;
      const { data: invoiceData, error: invoiceError } = await supabase
        .from("invoice")
        .select("*")
        .eq("user_id", userId)
        .order("createdAt", { ascending: true });

      if (invoiceError) {
        setErrorMsg(invoiceError.message);
        setLoadingInvoice(false);
        return;
      }

      setInvoices(invoiceData || []);
      setErrorMsg(null); // Clear any previous errors
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setLoadingInvoice(false);
    }
  };

  // Fetch invoices on component mount
  useEffect(() => {
    fetchInvoices();
  }, []);

  // Handler to refresh invoices after creation
  const handleInvoiceCreated = () => {
    console.log("Invoice created, refreshing list...");
    fetchInvoices();
  };

  return (
    <div className="p-6">
      {errorMsg && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error loading invoices</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
          <div>
            <CardTitle className="capitalize font-semibold text-2xl">Invoice Table</CardTitle>
            <CardDescription className="capitalize text-sm">
              Create, read, update or delete invoices
            </CardDescription>
          </div>
          {/* Pass the callback function to CreateInvoice */}
          <CreateInvoice onInvoiceCreated={handleInvoiceCreated} />
        </CardHeader>

        <CardContent>
          <Table>
            <TableCaption>Created invoices</TableCaption>

            <TableHeader>
              <TableRow>
                <TableHead></TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Client Name</TableHead>
                <TableHead>Client Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid Amount</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Operations</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loadingInvoice ? (
                <TableRow>
                  <TableCell colSpan={11}>
                    <Skeleton className="w-full h-10 my-4" />
                    <Skeleton className="w-full h-10 my-4" />
                    <Skeleton className="w-full h-10 my-4" />
                  </TableCell>
                </TableRow>
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11}>
                    <Empty>
                      <EmptyHeader>
                        <DatabaseZap className="h-6 w-6" />
                        <EmptyTitle>No Invoices</EmptyTitle>
                        <EmptyDescription>Start by creating an invoice</EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice, index) => (
                  <TableRow key={invoice.id || index}>
                    <TableCell>
                      <Checkbox id={`invoice-${invoice.id || index}`} />
                    </TableCell>
                    <TableCell>
                      {invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell>{invoice.invoiceID || "—"}</TableCell>
                    <TableCell>{invoice.clientName || "—"}</TableCell>
                    <TableCell>{invoice.clientEmail || "—"}</TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          invoice.status === "paid"
                            ? "bg-green-100 text-green-700"
                            : invoice.status === "sent"
                            ? "bg-blue-100 text-blue-700"
                            : invoice.status === "draft"
                            ? "bg-gray-100 text-gray-700"
                            : invoice.status === "overdue"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {invoice.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell>
                      {invoice.total?.toLocaleString("en-UG", {
                        style: "currency",
                        currency: "UGX",
                      })}
                    </TableCell>
                    <TableCell>
                      {invoice.paidAmount?.toLocaleString("en-UG", {
                        style: "currency",
                        currency: "UGX",
                      })}
                    </TableCell>
                    <TableCell>
                      {invoice.balance?.toLocaleString("en-UG", {
                        style: "currency",
                        currency: "UGX",
                      })}
                    </TableCell>

                    <TableCell className="flex flex-row gap-2 justify-between items-center">
                      <UpdateInvoice invoice={invoice} onUpdate={() => {
                          fetchInvoices(); 
                      }}/>
                      <InvoiceDelete invoice={invoice} 
                        onDelete={() => {
                          fetchInvoices(); 
                      }} />

                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}