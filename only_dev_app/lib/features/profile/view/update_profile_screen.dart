import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/widgets/app_widgets/app_textfield_widget.dart';
import 'package:only_dev_app/utils/custom_validator.dart';
import 'package:only_dev_app/utils/date_picker_utils.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:loading_btn/loading_btn.dart';
import 'package:only_dev_app/widgets/buttons/app_button_widget.dart';
import 'package:only_dev_app/widgets/other-widget/custom_date_picker_widget.dart';

class EditProfileInformation extends ConsumerStatefulWidget {
  const EditProfileInformation({
    super.key,
  });

  @override
  ConsumerState<EditProfileInformation> createState() =>
      EditProfileInformationState();
}

class EditProfileInformationState
    extends ConsumerState<EditProfileInformation> {
  String? email;
  String? photoURL;
  String? uid;
  TextEditingController txtfirstname = TextEditingController();
  TextEditingController txtlastname = TextEditingController();
  TextEditingController txtbio = TextEditingController();
  final User? _auth = locator<FirebaseAuth>().currentUser;
  final ValueNotifier<DateTime> _selectedDateNotifier =
      ValueNotifier<DateTime>(DateTime(2006, 1, 5));
  final ValueNotifier<String?> _errorTextFirstNameNotifier =
      ValueNotifier<String?>(null);
  final ValueNotifier<String?> _errorTextLastNameNotifier =
      ValueNotifier<String?>(null);
  final formKey = GlobalKey<FormState>();

  // Add ValueNotifier to track unsaved changes
  final ValueNotifier<bool> _hasUnsavedChanges = ValueNotifier<bool>(false);
  UserModel? userModel;

  /// Form values when the screen opened, used to detect real edits.
  String _initialFirstName = '';
  String _initialLastName = '';
  String _initialBio = '';
  DateTime? _initialDate;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final profileState = ref.read(userProfileProvider);
      userModel = profileState.user ?? ref.read(userNotifierProvider).userModel;
      if (userModel != null) {
        uid = _auth?.uid;
        photoURL = userModel!.photoURL;
        txtfirstname.text = userModel!.firstName;
        txtlastname.text = userModel!.lastName;
        txtbio.text = userModel!.bio ?? '';
        _selectedDateNotifier.value =
            DateTime.tryParse(userModel!.dob) ?? DateTime(2006, 1, 5);

        // Snapshot after filling the form: filling it fires the text
        // listeners, so re-check once everything is in place.
        _initialFirstName = txtfirstname.text;
        _initialLastName = txtlastname.text;
        _initialBio = txtbio.text;
        _initialDate = _selectedDateNotifier.value;
        _checkForUnsavedChanges();
      }
    });

    // Add listeners to detect changes in text fields
    txtfirstname.addListener(_checkForUnsavedChanges);
    txtlastname.addListener(_checkForUnsavedChanges);
    txtbio.addListener(_checkForUnsavedChanges);
  }

  @override
  void dispose() {
    _selectedDateNotifier.dispose();
    _errorTextFirstNameNotifier.dispose();
    _errorTextLastNameNotifier.dispose();
    _hasUnsavedChanges.dispose();
    txtfirstname.dispose();
    txtlastname.dispose();
    txtbio.dispose();
    super.dispose();
  }

  void handleInputChange(String value, bool isFirstName) {
    final regex = RegExp(r'^[a-zA-Z0-9]+$');
    String newValue = '';
    for (int i = 0; i < value.length; i++) {
      if (regex.hasMatch(value[i])) {
        newValue += value[i];
      }
    }

    if (isFirstName) {
      txtfirstname.value = TextEditingValue(
        text: newValue,
        selection: TextSelection.collapsed(offset: newValue.length),
      );
      _errorTextFirstNameNotifier.value = regex.hasMatch(newValue)
          ? null
          : 'Only letters and numbers are allowed.';
    } else {
      txtlastname.value = TextEditingValue(
        text: newValue,
        selection: TextSelection.collapsed(offset: newValue.length),
      );
      _errorTextLastNameNotifier.value = regex.hasMatch(newValue)
          ? null
          : 'Only letters and numbers are allowed.';
    }
  }

  void _checkForUnsavedChanges() {
    final initialDate = _initialDate;
    // Not filled yet: nothing the user could have changed.
    if (userModel == null || initialDate == null) return;
    final date = _selectedDateNotifier.value;
    final dateChanged = date.year != initialDate.year ||
        date.month != initialDate.month ||
        date.day != initialDate.day;

    _hasUnsavedChanges.value = txtfirstname.text != _initialFirstName ||
        txtlastname.text != _initialLastName ||
        txtbio.text != _initialBio ||
        dateChanged;
  }

  Future<void> onDateSelected(BuildContext context) async {
    final DateTime? pickedDate =
        await selectDate(context, _selectedDateNotifier.value);
    if (pickedDate != null && pickedDate != _selectedDateNotifier.value) {
      _selectedDateNotifier.value = pickedDate;
      _checkForUnsavedChanges();
    }
  }

  Future<bool> _onWillPop() async {
    if (_hasUnsavedChanges.value) {
      return await showDialog(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Unsaved Changes'),
              content: const Text(
                  'You have unsaved changes. Do you really want to exit?'),
              actions: <Widget>[
                TextButton(
                  onPressed: () => Navigator.of(context).pop(false),
                  child: const Text('No'),
                ),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(true),
                  child: const Text('Yes'),
                ),
              ],
            ),
          ) ??
          false;
    }
    return true;
  }

  Future<void> _showSuccessDialog() async {
    return showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Profile Updated'),
          content: const SingleChildScrollView(
            child: ListBody(
              children: <Widget>[
                Text('Your profile information has been successfully updated.'),
              ],
            ),
          ),
          actions: <Widget>[
            TextButton(
              child: const Text('OK'),
              onPressed: () {
                Navigator.of(context).pop();
                context.pop();
              },
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isdark = Theme.of(context).brightness == Brightness.dark;

    // Block back (system button / swipe) only while there are unsaved
    // changes, then ask. The dialog must open after a *blocked* pop: opening
    // it while a pop is in progress trips Navigator's `!_debugLocked` assert.
    return ValueListenableBuilder<bool>(
      valueListenable: _hasUnsavedChanges,
      builder: (context, hasUnsavedChanges, scaffold) => PopScope(
        canPop: !hasUnsavedChanges,
        onPopInvokedWithResult: (didPop, result) async {
          if (didPop) return;
          if (await _onWillPop() && context.mounted) {
            context.pop();
          }
        },
        child: scaffold!,
      ),
      child: Scaffold(
        appBar: AppBar(
          elevation: 0,
          leading: IconButton(
              splashRadius: 20,
              tooltip: 'Back',
              onPressed: () async {
                if (await _onWillPop()) {
                  if (!context.mounted) return;
                  context.pop();
                }
              },
              icon: Icon(
                size: 16,
                Icons.arrow_back_ios,
                color: isdark ? Colors.white : Colors.black,
              )),
          backgroundColor: Theme.of(context).scaffoldBackgroundColor,
          title: Text(
            'Change Profiles',
            style: TextStyle(
              color: isdark ? Colors.white : Colors.black,
            ),
          ),
        ),
        body: Padding(
          padding: EdgeInsets.only(
            top: MediaQuery.of(context).padding.top,
            left: 16.0,
            right: 16.0,
            bottom: 16.0,
          ),
          child: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.start,
                    children: [
                      Text(
                        'General Information',
                        style: TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      Expanded(
                        child: ValueListenableBuilder<String?>(
                          valueListenable: _errorTextFirstNameNotifier,
                          builder: (context, errorText, _) {
                            return AppTextField(
                              controller: txtfirstname,
                              labelText: 'First Name',
                              isRequired: true,
                              hintText: 'E.g., John',
                              errorText: errorText,
                              inputFormatters: [
                                FilteringTextInputFormatter.allow(
                                  RegExp(r'^[a-zA-Z0-9]+$'),
                                ),
                              ],
                              validator: (value) => customValidator(value),
                              onChanged: (value) =>
                                  handleInputChange(value, true),
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ValueListenableBuilder<String?>(
                          valueListenable: _errorTextLastNameNotifier,
                          builder: (context, errorText, _) {
                            return AppTextField(
                              controller: txtlastname,
                              labelText: 'Last Name',
                              isRequired: true,
                              hintText: 'E.g., Smith',
                              errorText: errorText,
                              validator: (value) => customValidator(value),
                              onChanged: (value) =>
                                  handleInputChange(value, false),
                              inputFormatters: [
                                FilteringTextInputFormatter.allow(
                                  RegExp(r'^[a-zA-Z0-9]+$'),
                                ),
                              ],
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  ValueListenableBuilder<DateTime>(
                    valueListenable: _selectedDateNotifier,
                    builder: (context, date, _) {
                      return CustomDatePicker(
                        selectedValue: '${date.day}/${date.month}/${date.year}',
                        onPressed: () {
                          onDateSelected(context);
                        },
                      );
                    },
                  ),
                  const SizedBox(height: 20),
                  AppTextField(
                    controller: txtbio,
                    labelText: 'Additional Bio (Optional)',
                    hintText: 'Add a bio...',
                    maxLines: 4,
                    maxLength: 100,
                    maxLengthEnforcement: MaxLengthEnforcement.enforced,
                  ),
                  const SizedBox(height: 20),
                  ValueListenableBuilder<bool>(
                    valueListenable: _hasUnsavedChanges,
                    builder: (context, hasChanges, child) {
                      return AppButtonWidget(
                        btnText: 'Save Changes',
                        borderRadius: 10,
                        enabled: hasChanges,
                        onTap: hasChanges
                            ? (startLoading, stopLoading, btnState) async {
                                if (btnState == ButtonState.idle) {
                                  startLoading();
                                  if (formKey.currentState!.validate()) {
                                    try {
                                      final updatedUser = await ref
                                          .read(userProfileProvider.notifier)
                                          .updateProfile(
                                            fullName:
                                                '${txtfirstname.text.trim()} ${txtlastname.text.trim()}',
                                            bio: txtbio.text.trim(),
                                          );
                                      if (!context.mounted) return;
                                      ref
                                          .read(userNotifierProvider)
                                          .setUserData(updatedUser);
                                      _hasUnsavedChanges.value = false;
                                      await _showSuccessDialog();
                                    } catch (e) {
                                      if (!context.mounted) return;
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(
                                        SnackBar(
                                            content: Text(
                                                'Failed to update profile: $e')),
                                      );
                                    }
                                  }
                                  stopLoading();
                                }
                              }
                            : null,
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
