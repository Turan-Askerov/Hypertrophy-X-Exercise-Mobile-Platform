import { useRef, useState, type ReactNode, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
  type ViewInstance,
} from 'react-native';

import { EyeIcon, EyeOffIcon } from '@/components/auth/auth-brand';
import { useFormFieldScroll } from './form-screen';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string | null;
  hint?: string;
  inputRef?: Ref<TextInputInstance>;
  passwordToggle?: boolean;
  leftIcon?: ReactNode | ((active: boolean) => ReactNode);
};

export function TextField({
  label,
  error,
  hint,
  inputRef,
  passwordToggle = false,
  leftIcon,
  ...inputProps
}: Props) {
  const [hidden, setHidden] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const wrapperRef = useRef<ViewInstance>(null);
  const formFieldScroll = useFormFieldScroll();
  const hasError = typeof error === 'string' && error !== '';
  const hasValue = typeof inputProps.value === 'string' && inputProps.value.length > 0;
  const isActive = isFocused || hasValue;
  const showFloatingLabel = isFocused || hasValue;

  const renderedLeftIcon =
    typeof leftIcon === 'function' ? leftIcon(isActive) : leftIcon;

  return (
    <View ref={wrapperRef} collapsable={false} style={styles.wrapper}>
      <View
        testID="hx-text-field-container"
        style={[
          styles.field,
          hasValue && !isFocused && styles.fieldFilled,
          isFocused && styles.fieldFocused,
          hasError && styles.fieldError,
        ]}
      >
        {renderedLeftIcon ? (
          <View style={styles.leftIconContainer}>{renderedLeftIcon}</View>
        ) : null}

        <View style={styles.inputCol}>
          {showFloatingLabel ? (
            <Text style={[styles.microLabel, hasError && styles.microLabelError]}>
              {label}
            </Text>
          ) : null}
          <TextInput
            {...inputProps}
            ref={inputRef}
            style={[styles.input, showFloatingLabel && styles.inputWithLabel]}
            placeholder={
              showFloatingLabel
                ? (inputProps.placeholder ?? '')
                : (inputProps.placeholder || label)
            }
            placeholderTextColor="#64748B"
            accessibilityLabel={label}
            secureTextEntry={passwordToggle ? hidden : inputProps.secureTextEntry}
            onFocus={(e) => {
              setIsFocused(true);
              formFieldScroll?.notifyFieldFocus(wrapperRef);
              inputProps.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              inputProps.onBlur?.(e);
            }}
          />
        </View>

        {passwordToggle && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Şifreyi göster' : 'Şifreyi gizle'}
            hitSlop={10}
            style={styles.toggleBtn}
          >
            {hidden ? <EyeOffIcon active={isActive} /> : <EyeIcon active={isActive} />}
          </Pressable>
        )}
      </View>

      {hasError ? <Text style={styles.error}>{error}</Text> : null}
      {!hasError && hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  field: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#0E1322',
  },
  fieldFilled: {
    borderColor: 'rgba(192, 132, 252, 0.50)',
  },
  fieldFocused: {
    borderColor: '#C084FC',
    backgroundColor: '#12182B',
  },
  fieldError: {
    borderColor: '#FB7185',
  },
  leftIconContainer: {
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputCol: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  microLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  microLabelError: {
    color: '#FB7185',
  },
  input: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFC',
    paddingVertical: 6,
  },
  inputWithLabel: {
    paddingVertical: 1,
  },
  toggleBtn: {
    padding: 4,
    marginLeft: 8,
  },
  error: {
    color: '#FB7185',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 4,
    fontWeight: '600',
  },
  hint: {
    color: '#64748B',
    fontSize: 11.5,
    marginTop: 6,
    marginLeft: 4,
    lineHeight: 16,
  },
});
