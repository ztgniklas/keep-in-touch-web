import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Users, Bell, Shield, Smartphone, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

export function OnboardingFlow() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user has completed onboarding
    const hasCompletedOnboarding = localStorage.getItem('onboarding-completed');
    if (!hasCompletedOnboarding) {
      setIsOpen(true);
    }
  }, []);

  const steps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to Keep in Touch',
      description: 'Never lose touch with the people who matter most',
      icon: <Users className="h-8 w-8 text-primary" />,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Keep in Touch helps you maintain meaningful relationships by reminding you 
            to reach out to friends, family, and colleagues at the right time.
          </p>
          <div className="grid gap-3">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-primary rounded-full" />
              <span className="text-sm">Simple contact management</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-primary rounded-full" />
              <span className="text-sm">Smart reminder scheduling</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-primary rounded-full" />
              <span className="text-sm">Conversation starter suggestions</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'contacts',
      title: 'Manage Your Contacts',
      description: 'Add and organize the people in your network',
      icon: <Users className="h-8 w-8 text-primary" />,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Start by adding your contacts. You only need a name to get started - 
            you can add more details later.
          </p>
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Pro Tips:</h4>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• Organize contacts into groups (Family, Friends, Work)</li>
              <li>• Add notes to remember important details</li>
              <li>• Set custom reminder frequencies for each contact</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'reminders',
      title: 'Set Up Reminders',
      description: 'Never forget to reach out again',
      icon: <Bell className="h-8 w-8 text-primary" />,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Set reminder frequencies for your contacts. The app will notify you 
            when it's time to reach out.
          </p>
          <div className="grid gap-2">
            <div className="flex items-center justify-between p-2 bg-muted/30 rounded">
              <span className="text-sm">Family</span>
              <Badge variant="secondary">Weekly</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/30 rounded">
              <span className="text-sm">Close Friends</span>
              <Badge variant="secondary">Bi-weekly</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/30 rounded">
              <span className="text-sm">Colleagues</span>
              <Badge variant="secondary">Monthly</Badge>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'notifications',
      title: 'Enable Notifications',
      description: 'Get timely reminders to stay connected',
      icon: <Smartphone className="h-8 w-8 text-primary" />,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Enable browser notifications to receive reminders even when the app isn't open.
          </p>
          <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-3">
              <Bell className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900 dark:text-blue-100">
                  Notification Permission Required
                </h4>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  We'll ask for permission to send you notifications. You can change this anytime in settings.
                </p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'privacy',
      title: 'Your Privacy Matters',
      description: 'Your data stays private and secure',
      icon: <Shield className="h-8 w-8 text-primary" />,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Keep in Touch is designed with privacy in mind. Your contact data is stored locally 
            on your device and never shared with third parties.
          </p>
          <div className="grid gap-3">
            <div className="flex items-center gap-3">
              <Check className="h-4 w-4 text-green-600" />
              <span className="text-sm">Local data storage</span>
            </div>
            <div className="flex items-center gap-3">
              <Check className="h-4 w-4 text-green-600" />
              <span className="text-sm">No data sharing</span>
            </div>
            <div className="flex items-center gap-3">
              <Check className="h-4 w-4 text-green-600" />
              <span className="text-sm">Export your data anytime</span>
            </div>
          </div>
        </div>
      )
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    // Mark onboarding as completed
    localStorage.setItem('onboarding-completed', 'true');
    
    // Request notification permission if on the notifications step
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    
    setIsOpen(false);
    navigate('/contacts'); // Navigate to contacts page to start adding contacts
  };

  const handleSkip = () => {
    localStorage.setItem('onboarding-completed', 'true');
    setIsOpen(false);
  };

  const currentStepData = steps[currentStep];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[500px]" aria-describedby="onboarding-description">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            {currentStepData.icon}
            <div>
              <DialogTitle>{currentStepData.title}</DialogTitle>
              <DialogDescription id="onboarding-description">
                {currentStepData.description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4">
          {/* Progress indicator */}
          <div className="flex items-center gap-2 mb-6">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  index <= currentStep ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          {/* Step content */}
          <div className="min-h-[200px]">
            {currentStepData.content}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={handleSkip}
              className="text-muted-foreground"
            >
              Skip tour
            </Button>
            <span className="text-sm text-muted-foreground">
              {currentStep + 1} of {steps.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <Button variant="outline" onClick={handlePrevious}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
            )}
            <Button onClick={handleNext}>
              {currentStep === steps.length - 1 ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Get Started
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}