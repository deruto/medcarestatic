import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertBookingSchema } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Calendar, Loader2, Mail } from 'lucide-react';
import type { z } from 'zod';

type BookingForm = z.infer<typeof insertBookingSchema>;

const services = [
  'Laser Dentistry',
  'Root Canal Treatment',
  'Dental Implants',
  'Oral Surgery & Jaw Care',
  'Smile Design',
  'Preventive Care'
];

export default function BookingForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<BookingForm>({
    resolver: zodResolver(insertBookingSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      service: '',
      date: '',
      notes: ''
    }
  });

  const bookingMutation = useMutation({
    mutationFn: async (data: BookingForm) => {
      // For shared hosting, redirect to WhatsApp with pre-filled message
      const message = `Hello! I'd like to book an appointment for ${data.service}.

*Booking Details:*
Name: ${data.name}
Email: ${data.email}
Phone: ${data.phone}
Service: ${data.service}
${data.date ? `Preferred Date: ${data.date}` : ''}
${data.notes ? `Notes: ${data.notes}` : ''}

Please confirm my appointment. Thank you!`;

      const whatsappUrl = `https://wa.me/919810034578?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      
      return { success: true };
    },
    onSuccess: (data) => {
      toast({
        title: "Redirecting to WhatsApp!",
        description: "Your booking details have been prepared. Please send the message to confirm your appointment.",
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Booking Failed",
        description: error.message || "Failed to prepare booking. Please try again.",
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: BookingForm) => {
    bookingMutation.mutate(data);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your full name" {...field} data-testid="input-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Enter your email address" {...field} data-testid="input-email" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter your phone number" {...field} data-testid="input-phone" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="service"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Service</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-service">
                        <SelectValue placeholder="Choose a service" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service} value={service}>
                          {service}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value || ''} data-testid="input-date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Notes (Optional)</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Any specific concerns or requests?" 
                    rows={3} 
                    {...field} 
                    value={field.value || ''} 
                    data-testid="textarea-notes"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary-dark text-white py-4 text-lg font-semibold transition-all duration-300 transform hover:scale-105"
            disabled={bookingMutation.isPending}
            data-testid="button-submit"
          >
            {bookingMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Booking...
              </>
            ) : (
              <>
                <Calendar className="mr-2 h-4 w-4" />
                Book Appointment
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
